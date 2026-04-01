import { closeDb, query } from '../db/client';

async function main(): Promise<void> {
  await query('TRUNCATE TABLE events RESTART IDENTITY');
  await query("DELETE FROM project_docs WHERE id::text LIKE 'temp-%'");

  await query("LOAD 'age'");
  await query('SET search_path = ag_catalog, "$user", public');
  await query(`
    SELECT * FROM cypher('dev_graph', $$
      MATCH (n) DETACH DELETE n
      RETURN 1
    $$) AS (deleted agtype)
  `).catch(() => {
    console.log('Graph not initialized yet, skipping graph reset.');
  });

  console.log('Soft reset complete: events cleared, temp docs removed, graph cleaned (if present).');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
