import { sql } from "drizzle-orm";
import { closeDb } from "../../db/client";
import { db } from "../../db/drizzle";
import { projectDocs } from "../../db/schema/02-jsonb";

async function main(): Promise<void> {
  // Navigate a nested JSONB path: -> returns jsonb, ->> returns text
  console.log("\nJSONB nested query: repo.name = hackmap");
  const byRepo = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      repoName: sql<string>`${projectDocs.metadata}->'repo'->>'name'`,
    })
    .from(projectDocs)
    .where(sql`${projectDocs.metadata}->'repo'->>'name' = 'hackmap'`);
  console.table(byRepo);
  // Uses the expression index idx_project_docs_repo_name for fast lookups

  // Containment operator @> checks if the JSONB array includes the given element — leverages GIN index
  console.log("\nJSONB array filter: tags contains postgis");
  const byTag = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      tags: sql<string>`${projectDocs.metadata}->'tags'`,
    })
    .from(projectDocs)
    .where(sql`${projectDocs.metadata}->'tags' @> '["postgis"]'::jsonb`);
  console.table(byTag);
  // @> is the most performant way to search inside JSONB arrays

  // Deep nested traversal: chain multiple -> operators to reach any depth level
  console.log("\nJSONB deep filter: ci.pipeline.status = green");
  const byPipeline = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      pipelineStatus: sql<string>`${projectDocs.metadata}->'ci'->'pipeline'->>'status'`,
    })
    .from(projectDocs)
    .where(sql`${projectDocs.metadata}->'ci'->'pipeline'->>'status' = 'green'`);
  console.table(byPipeline);
  // No dedicated index here — a GIN index on the whole metadata column would cover this too
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
