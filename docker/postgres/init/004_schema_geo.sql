CREATE TABLE IF NOT EXISTS hackathons (
  id UUID PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  city TEXT NOT NULL,
  starts_at TIMESTAMPTZ NOT NULL,
  required_stack_id INT REFERENCES stacks(id),
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS developer_locations (
  developer_id UUID PRIMARY KEY REFERENCES developers(id) ON DELETE CASCADE,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hackathons_location ON hackathons USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_developer_locations_location ON developer_locations USING GIST (location);
