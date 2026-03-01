import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db } from '../db/drizzle';
import { closeDb, query } from '../db/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main(): Promise<void> {
  await query('CREATE SCHEMA IF NOT EXISTS drizzle');
  await migrate(db, {
    migrationsFolder: path.join(__dirname, '..', 'drizzle')
  });
  console.log('Drizzle migrations applied.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
