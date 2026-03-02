import { eq, sql } from 'drizzle-orm';
import { closeDb } from '../../db/client';
import { db } from '../../db/drizzle';
import { projectStacks, stacks } from '../../db/schema/00-core';
import { projectDocs } from '../../db/schema/02-jsonb';
import { DEFAULT_QUERY_VECTOR } from '../../db/schema/03-vector';

async function main(): Promise<void> {
  console.log('\nTop-k vector similarity search:');
  const topK = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      distance: sql<number>`${projectDocs.embedding} <-> ${DEFAULT_QUERY_VECTOR}::vector`,
    })
    .from(projectDocs)
    .orderBy(sql`${projectDocs.embedding} <-> ${DEFAULT_QUERY_VECTOR}::vector`)
    .limit(3);
  console.table(topK);

  console.log('\nHybrid search: stack = TypeScript + vector ranking');
  const hybrid = await db
    .select({
      id: projectDocs.id,
      title: projectDocs.title,
      stackName: stacks.name,
      distance: sql<number>`${projectDocs.embedding} <-> ${DEFAULT_QUERY_VECTOR}::vector`,
    })
    .from(projectDocs)
    .innerJoin(projectStacks, eq(projectStacks.projectId, projectDocs.projectId))
    .innerJoin(stacks, eq(stacks.id, projectStacks.stackId))
    .where(eq(stacks.name, 'TypeScript'))
    .orderBy(sql`${projectDocs.embedding} <-> ${DEFAULT_QUERY_VECTOR}::vector`)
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
