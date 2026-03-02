import { sql } from 'drizzle-orm';
import { closeDb } from '../../db/client';
import { db } from '../../db/drizzle';
import { projectDocs } from '../../db/schema/02-jsonb';

async function main(): Promise<void> {
  console.log('\nJSONB nested query: repo.name = hackmap');
  const byRepo = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      repoName: sql<string>`${projectDocs.metadata}->'repo'->>'name'`,
    })
    .from(projectDocs)
    .where(sql`${projectDocs.metadata}->'repo'->>'name' = 'hackmap'`);
  console.table(byRepo);

  console.log('\nJSONB array filter: tags contains postgis');
  const byTag = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      tags: sql<string>`${projectDocs.metadata}->'tags'`,
    })
    .from(projectDocs)
    .where(sql`${projectDocs.metadata}->'tags' @> '["postgis"]'::jsonb`);
  console.table(byTag);

  console.log('\nJSONB deep filter: ci.pipeline.status = green');
  const byPipeline = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      pipelineStatus: sql<string>`${projectDocs.metadata}->'ci'->'pipeline'->>'status'`,
    })
    .from(projectDocs)
    .where(sql`${projectDocs.metadata}->'ci'->'pipeline'->>'status' = 'green'`);
  console.table(byPipeline);

  console.log('\nGIN index check on metadata:');
  const indexCheck = await db.execute(sql`
    SELECT indexname, indexdef
    FROM pg_indexes
    WHERE tablename = 'project_docs' AND indexname = 'idx_project_docs_metadata_gin'
  `);
  console.table(indexCheck.rows);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
