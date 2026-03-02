CREATE TABLE IF NOT EXISTS developers (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  home_city TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stacks (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  summary TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS developer_stacks (
  developer_id UUID NOT NULL REFERENCES developers(id) ON DELETE CASCADE,
  stack_id INT NOT NULL REFERENCES stacks(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  PRIMARY KEY (developer_id, stack_id)
);

CREATE TABLE IF NOT EXISTS project_stacks (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stack_id INT NOT NULL REFERENCES stacks(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, stack_id)
);

CREATE TABLE IF NOT EXISTS project_members (
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  developer_id UUID NOT NULL REFERENCES developers(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  PRIMARY KEY (project_id, developer_id)
);

CREATE TABLE IF NOT EXISTS events (
  id BIGSERIAL PRIMARY KEY,
  channel TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_docs (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB NOT NULL,
  embedding VECTOR(384),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_docs_metadata_gin ON project_docs USING GIN (metadata);
CREATE INDEX IF NOT EXISTS idx_project_docs_embedding_hnsw ON project_docs USING hnsw (embedding vector_l2_ops);
