import { closeDb, query } from '../../db/client';

const CHANNEL = 'dev_events';

type BusEvent = {
  type: 'project.updated' | 'developer.joined';
  projectId?: string;
  developerId?: string;
  at: string;
};

async function publish(event: BusEvent): Promise<void> {
  const payload = JSON.stringify(event);

  await query('SELECT pg_notify($1, $2)', [CHANNEL, payload]);
  await query('INSERT INTO events (channel, payload) VALUES ($1, $2::jsonb)', [CHANNEL, payload]);

  console.log('Published event:', event);
}

async function main(): Promise<void> {
  await publish({
    type: 'project.updated',
    projectId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    at: new Date().toISOString()
  });

  await publish({
    type: 'developer.joined',
    developerId: '55555555-5555-5555-5555-555555555555',
    at: new Date().toISOString()
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
