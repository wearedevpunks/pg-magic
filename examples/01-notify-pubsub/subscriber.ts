import 'dotenv/config';
import { Client } from 'pg';

const CHANNEL = 'dev_events';
const DATABASE_URL = process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/pg_magic';

async function main(): Promise<void> {
  const client = new Client({ connectionString: DATABASE_URL });
  await client.connect();

  client.on('notification', (msg) => {
    if (msg.channel !== CHANNEL) {
      return;
    }

    const payload = msg.payload ?? '';
    try {
      console.log('[event]', JSON.parse(payload));
    } catch {
      console.log('[event-raw]', payload);
    }
  });

  await client.query(`LISTEN ${CHANNEL}`);
  console.log(`Listening on channel: ${CHANNEL}`);

  const shutdown = async () => {
    console.log('\nStopping subscriber...');
    await client.end();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
