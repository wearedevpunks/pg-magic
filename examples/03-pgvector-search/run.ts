import { closeDb, query } from '../../db/client';
import { DEFAULT_QUERY_VECTOR } from '../../db/schema/03-vector';

async function main(): Promise<void> {
  console.log('\nTop-k vector similarity search:');
  const topK = await query(
    `
    SELECT id, title, embedding <-> $1::vector AS distance
    FROM project_docs
    ORDER BY embedding <-> $1::vector
    LIMIT 3
  `,
    [DEFAULT_QUERY_VECTOR]
  );
  console.table(topK.rows);

  console.log('\nHybrid search: stack = TypeScript + vector ranking');
  const hybrid = await query(
    `
    SELECT d.id, d.title, s.name AS stack_name, d.embedding <-> $1::vector AS distance
    FROM project_docs d
    JOIN project_stacks ps ON ps.project_id = d.project_id
    JOIN stacks s ON s.id = ps.stack_id
    WHERE s.name = 'TypeScript'
    ORDER BY d.embedding <-> $1::vector
    LIMIT 5
  `,
    [DEFAULT_QUERY_VECTOR]
  );
  console.table(hybrid.rows);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
