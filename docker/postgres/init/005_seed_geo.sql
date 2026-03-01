INSERT INTO hackathons (id, name, city, starts_at, required_stack_id, location) VALUES
  (
    'h1111111-1111-1111-1111-111111111111',
    'Hack the Milan 2026',
    'Milan',
    '2026-05-20T09:00:00Z',
    1,
    ST_SetSRID(ST_MakePoint(9.1900, 45.4642), 4326)::geography
  ),
  (
    'h2222222-2222-2222-2222-222222222222',
    'Roma Data Sprint',
    'Rome',
    '2026-06-10T09:00:00Z',
    2,
    ST_SetSRID(ST_MakePoint(12.4964, 41.9028), 4326)::geography
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO developer_locations (developer_id, location, updated_at) VALUES
  ('11111111-1111-1111-1111-111111111111', ST_SetSRID(ST_MakePoint(9.1800, 45.4700), 4326)::geography, now()),
  ('22222222-2222-2222-2222-222222222222', ST_SetSRID(ST_MakePoint(12.5000, 41.9000), 4326)::geography, now()),
  ('33333333-3333-3333-3333-333333333333', ST_SetSRID(ST_MakePoint(7.6869, 45.0703), 4326)::geography, now()),
  ('44444444-4444-4444-4444-444444444444', ST_SetSRID(ST_MakePoint(11.3426, 44.4949), 4326)::geography, now()),
  ('55555555-5555-5555-5555-555555555555', ST_SetSRID(ST_MakePoint(11.2558, 43.7696), 4326)::geography, now())
ON CONFLICT (developer_id) DO UPDATE
SET location = EXCLUDED.location,
    updated_at = EXCLUDED.updated_at;
