import { closeDb, query } from '../../db/client';

const HACKATHON_NAME = 'Hack the Milan 2026';
const RADIUS_METERS = 150_000;

async function main(): Promise<void> {
  console.log(`\nDevelopers within ${RADIUS_METERS / 1000}km of ${HACKATHON_NAME}:`);
  const nearby = await query(
    `
    SELECT
      d.name AS developer,
      d.home_city,
      h.name AS hackathon,
      round((ST_Distance(dl.location, h.location) / 1000)::numeric, 2) AS distance_km
    FROM developer_locations dl
    JOIN developers d ON d.id = dl.developer_id
    JOIN hackathons h ON h.name = $1
    WHERE ST_DWithin(dl.location, h.location, $2)
    ORDER BY ST_Distance(dl.location, h.location)
  `,
    [HACKATHON_NAME, RADIUS_METERS]
  );
  console.table(nearby.rows);

  console.log('\nNearby developers with required stack match:');
  const matching = await query(
    `
    SELECT
      d.name AS developer,
      s.name AS required_stack,
      round((ST_Distance(dl.location, h.location) / 1000)::numeric, 2) AS distance_km
    FROM developer_locations dl
    JOIN developers d ON d.id = dl.developer_id
    JOIN hackathons h ON h.name = $1
    JOIN stacks s ON s.id = h.required_stack_id
    JOIN developer_stacks ds ON ds.developer_id = d.id AND ds.stack_id = h.required_stack_id
    WHERE ST_DWithin(dl.location, h.location, $2)
    ORDER BY ST_Distance(dl.location, h.location)
  `,
    [HACKATHON_NAME, RADIUS_METERS]
  );
  console.table(matching.rows);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
