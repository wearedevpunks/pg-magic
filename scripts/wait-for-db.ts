import { closeDb, query } from '../db/client';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
  const retries = 60;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await query('select 1');
      console.log('Database is ready.');
      await closeDb();
      return;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.log(`Waiting for database (${attempt}/${retries}): ${reason}`);
      await sleep(1000);
    }
  }

  await closeDb();
  throw new Error('Database did not become ready in time.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
