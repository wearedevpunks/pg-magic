import { sql as dsql } from 'drizzle-orm';
import { closeDb } from '../../db/client';
import { db } from '../../db/drizzle';

function rowsOf<T>(result: unknown): T[] {
  if (Array.isArray(result)) {
    return result as T[];
  }
  if (result && typeof result === 'object' && 'rows' in result) {
    return (result as { rows: T[] }).rows;
  }
  return [];
}

async function main(): Promise<void> {
  console.log('\nJSONB nested query: repo.name = hackmap');
  const byRepo = await db.execute(dsql`
    SELECT id, title, metadata->'repo'->>'name' AS repo_name
    FROM project_docs
    WHERE metadata->'repo'->>'name' = 'hackmap'
  `);
  console.table(rowsOf(byRepo));

  console.log('\nJSONB array filter: tags contains postgis');
  const byTag = await db.execute(dsql`
    SELECT id, title, metadata->'tags' AS tags
    FROM project_docs
    WHERE metadata->'tags' @> '["postgis"]'::jsonb
  `);
  console.table(rowsOf(byTag));

  console.log('\nJSONB deep filter: ci.pipeline.status = green');
  const byPipeline = await db.execute(dsql`
    SELECT id, title, metadata->'ci'->'pipeline'->>'status' AS pipeline_status
    FROM project_docs
    WHERE metadata->'ci'->'pipeline'->>'status' = 'green'
  `);
  console.table(rowsOf(byPipeline));

  console.log('\nGIN index check on metadata:');
  const indexCheck = await db.execute(dsql`
    SELECT indexname, indexdef
    FROM pg_indexes
    WHERE tablename = 'project_docs' AND indexname = 'idx_project_docs_metadata_gin'
  `);
  console.table(rowsOf(indexCheck));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
