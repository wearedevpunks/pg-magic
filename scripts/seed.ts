import { closeDb, query } from "../db/client";
import { embed, toSql } from "../db/embeddings";

async function main(): Promise<void> {
  await query(`
    INSERT INTO developers (id, name, email, home_city) VALUES
      ('11111111-1111-1111-1111-111111111111', 'Alice Rossi', 'alice@devpunks.io', 'Alessandria'),
      ('22222222-2222-2222-2222-222222222222', 'Marco Bianchi', 'marco@devpunks.io', 'Rome'),
      ('33333333-3333-3333-3333-333333333333', 'Giulia Verdi', 'giulia@devpunks.io', 'Turin'),
      ('44444444-4444-4444-4444-444444444444', 'Luca Neri', 'luca@devpunks.io', 'Genova'),
      ('55555555-5555-5555-5555-555555555555', 'Sara Blu', 'sara@devpunks.io', 'Florence')
    ON CONFLICT (id) DO NOTHING
  `);

  await query(`
    INSERT INTO stacks (id, name) VALUES
      (1, 'TypeScript'),
      (2, 'PostgreSQL'),
      (3, 'Docker'),
      (4, 'Go'),
      (5, 'Rust'),
      (6, 'Python')
    ON CONFLICT (id) DO NOTHING
  `);

  await query(`SELECT setval('stacks_id_seq', (SELECT max(id) FROM stacks))`);

  await query(`
    INSERT INTO projects (id, name, summary, status) VALUES
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'OpsGraph', 'Dependency mapping for internal services', 'active'),
      ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'PromptHub', 'Knowledge base for AI prompts and runbooks', 'active'),
      ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'HackMap', 'Hackathon planning and geospatial matching', 'planning')
    ON CONFLICT (id) DO NOTHING
  `);

  await query(`
    INSERT INTO developer_stacks (developer_id, stack_id, level) VALUES
      ('11111111-1111-1111-1111-111111111111', 1, 'advanced'),
      ('11111111-1111-1111-1111-111111111111', 2, 'advanced'),
      ('22222222-2222-2222-2222-222222222222', 2, 'advanced'),
      ('22222222-2222-2222-2222-222222222222', 3, 'intermediate'),
      ('33333333-3333-3333-3333-333333333333', 1, 'intermediate'),
      ('33333333-3333-3333-3333-333333333333', 6, 'advanced'),
      ('44444444-4444-4444-4444-444444444444', 4, 'advanced'),
      ('44444444-4444-4444-4444-444444444444', 2, 'intermediate'),
      ('55555555-5555-5555-5555-555555555555', 5, 'advanced'),
      ('55555555-5555-5555-5555-555555555555', 2, 'intermediate')
    ON CONFLICT (developer_id, stack_id) DO NOTHING
  `);

  await query(`
    INSERT INTO project_stacks (project_id, stack_id) VALUES
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 4),
      ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1),
      ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2),
      ('cccccccc-cccc-cccc-cccc-cccccccccccc', 1),
      ('cccccccc-cccc-cccc-cccc-cccccccccccc', 3)
    ON CONFLICT (project_id, stack_id) DO NOTHING
  `);

  await query(`
    INSERT INTO project_members (project_id, developer_id, role) VALUES
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'tech-lead'),
      ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'backend-dev'),
      ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'maintainer'),
      ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'ml-dev'),
      ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'architect'),
      ('cccccccc-cccc-cccc-cccc-cccccccccccc', '55555555-5555-5555-5555-555555555555', 'systems-dev')
    ON CONFLICT (project_id, developer_id) DO NOTHING
  `);

  await query(`
    INSERT INTO project_docs (id, project_id, title, content, metadata) VALUES
      (
        'd1111111-1111-1111-1111-111111111111',
        'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        'PromptHub deployment notes',
        'Use blue/green deploy with migration gate and smoke tests.',
        '{"repo": {"name": "prompthub-api", "main_branch": "main"}, "ci": {"provider": "github-actions", "pipeline": {"status": "green", "duration_ms": 252000}}, "owners": [{"name": "Alice Rossi", "team": "platform"}], "tags": ["deploy", "typescript", "api"]}'::jsonb
      ),
      (
        'd2222222-2222-2222-2222-222222222222',
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        'OpsGraph ingestion plan',
        'Ingest service dependency metadata every 5 minutes.',
        '{"repo": {"name": "opsgraph-core", "main_branch": "master"}, "ci": {"provider": "gitlab", "pipeline": {"status": "yellow", "duration_ms": 188000}}, "owners": [{"name": "Marco Bianchi", "team": "core"}], "tags": ["graph", "postgres", "batch"]}'::jsonb
      ),
      (
        'd3333333-3333-3333-3333-333333333333',
        'cccccccc-cccc-cccc-cccc-cccccccccccc',
        'HackMap matching strategy',
        'Match developers to nearest hackathon based on stack fit and travel distance.',
        '{"repo": {"name": "hackmap", "main_branch": "develop"}, "ci": {"provider": "github-actions", "pipeline": {"status": "green", "duration_ms": 96000}}, "owners": [{"name": "Sara Blu", "team": "research"}], "tags": ["geo", "postgis", "matching"]}'::jsonb
      )
    ON CONFLICT (id) DO NOTHING
  `);

  // Compute embeddings from document content using all-MiniLM-L6-v2
  const docs = await query<{ id: string; content: string }>(
    `SELECT id, content FROM project_docs WHERE embedding IS NULL`,
  );
  if (docs.rows.length > 0) {
    const texts = docs.rows.map((d) => d.content);
    const vectors = await embed(texts);
    for (let i = 0; i < docs.rows.length; i++) {
      await query(
        `UPDATE project_docs SET embedding = $1::vector WHERE id = $2`,
        [toSql(vectors[i]), docs.rows[i].id],
      );
    }
    console.log(`Computed embeddings for ${docs.rows.length} documents.`);
  }

  await query(`
    INSERT INTO hackathons (id, name, city, starts_at, required_stack_id, location) VALUES
      (
        'a1111111-1111-1111-1111-111111111111',
        'Punkaton 2026',
        'Turin',
        '2026-04-11T09:00:00Z',
        1,
        ST_SetSRID(ST_MakePoint(7.6869, 45.0703), 4326)::geography
      ),
      (
        'a2222222-2222-2222-2222-222222222222',
        'Roma Data Sprint',
        'Rome',
        '2026-06-10T09:00:00Z',
        2,
        ST_SetSRID(ST_MakePoint(12.4964, 41.9028), 4326)::geography
      )
    ON CONFLICT (id) DO UPDATE
    SET name = EXCLUDED.name,
        city = EXCLUDED.city,
        starts_at = EXCLUDED.starts_at,
        required_stack_id = EXCLUDED.required_stack_id,
        location = EXCLUDED.location
  `);

  await query(`
    INSERT INTO developer_locations (developer_id, location, updated_at) VALUES
      ('11111111-1111-1111-1111-111111111111', ST_SetSRID(ST_MakePoint(8.2075, 44.8982), 4326)::geography, now()),
      ('22222222-2222-2222-2222-222222222222', ST_SetSRID(ST_MakePoint(12.5000, 41.9000), 4326)::geography, now()),
      ('33333333-3333-3333-3333-333333333333', ST_SetSRID(ST_MakePoint(7.6869, 45.0703), 4326)::geography, now()),
      ('44444444-4444-4444-4444-444444444444', ST_SetSRID(ST_MakePoint(8.6200, 45.4494), 4326)::geography, now()),
      ('55555555-5555-5555-5555-555555555555', ST_SetSRID(ST_MakePoint(11.2558, 43.7696), 4326)::geography, now())
    ON CONFLICT (developer_id) DO UPDATE
    SET location = EXCLUDED.location,
        updated_at = EXCLUDED.updated_at
  `);

  console.log("Seed completed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
