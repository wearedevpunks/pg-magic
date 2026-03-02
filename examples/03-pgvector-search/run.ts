import { eq, sql } from 'drizzle-orm';
import { closeDb } from '../../db/client';
import { db } from '../../db/drizzle';
import { embedQuery, toSql } from '../../db/embeddings';
import { projectStacks, stacks } from '../../db/schema/00-core';
import { projectDocs } from '../../db/schema/02-jsonb';

const SEARCH_TEXT = 'deployment strategy with blue green rollout';

async function main(): Promise<void> {
  // Step 1: Convert the search text into a 384-dim embedding using all-MiniLM-L6-v2
  console.log(`\nEmbedding search query: "${SEARCH_TEXT}"`);
  const queryVector = await embedQuery(SEARCH_TEXT);
  const queryVectorSql = toSql(queryVector);
  console.log(`Vector (first 5 dims): [${queryVector.slice(0, 5).map((v) => v.toFixed(4)).join(', ')}, ...]`);

  // Step 2: Find the most similar documents using L2 distance (<->)
  console.log('\nTop-k vector similarity search:');
  const topK = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      distance: sql<number>`${projectDocs.embedding} <-> ${queryVectorSql}::vector`,
    })
    .from(projectDocs)
    .orderBy(sql`${projectDocs.embedding} <-> ${queryVectorSql}::vector`)
    .limit(3);
  console.table(topK);

  // Step 3: Hybrid search — combine vector similarity with a metadata filter
  console.log('\nHybrid search: stack = TypeScript + vector ranking');
  const hybrid = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      stackName: stacks.name,
      distance: sql<number>`${projectDocs.embedding} <-> ${queryVectorSql}::vector`,
    })
    .from(projectDocs)
    .innerJoin(projectStacks, eq(projectStacks.projectId, projectDocs.projectId))
    .innerJoin(stacks, eq(stacks.id, projectStacks.stackId))
    .where(eq(stacks.name, 'TypeScript'))
    .orderBy(sql`${projectDocs.embedding} <-> ${queryVectorSql}::vector`)
    .limit(5);
  console.table(hybrid);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
