CREATE TABLE IF NOT EXISTS "developers" (
  "id" uuid PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL,
  "home_city" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "developers_email_key" ON "developers" USING btree ("email");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "stacks" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "stacks_name_key" ON "stacks" USING btree ("name");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "projects" (
  "id" uuid PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "summary" text NOT NULL,
  "status" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "projects_name_key" ON "projects" USING btree ("name");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "developer_stacks" (
  "developer_id" uuid NOT NULL,
  "stack_id" integer NOT NULL,
  "level" text NOT NULL,
  CONSTRAINT "developer_stacks_developer_id_stack_id_pk" PRIMARY KEY("developer_id", "stack_id"),
  CONSTRAINT "developer_stacks_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developers"("id") ON DELETE CASCADE,
  CONSTRAINT "developer_stacks_stack_id_fkey" FOREIGN KEY ("stack_id") REFERENCES "stacks"("id") ON DELETE CASCADE
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "project_stacks" (
  "project_id" uuid NOT NULL,
  "stack_id" integer NOT NULL,
  CONSTRAINT "project_stacks_project_id_stack_id_pk" PRIMARY KEY("project_id", "stack_id"),
  CONSTRAINT "project_stacks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE,
  CONSTRAINT "project_stacks_stack_id_fkey" FOREIGN KEY ("stack_id") REFERENCES "stacks"("id") ON DELETE CASCADE
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "project_members" (
  "project_id" uuid NOT NULL,
  "developer_id" uuid NOT NULL,
  "role" text NOT NULL,
  CONSTRAINT "project_members_project_id_developer_id_pk" PRIMARY KEY("project_id", "developer_id"),
  CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE,
  CONSTRAINT "project_members_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developers"("id") ON DELETE CASCADE
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "events" (
  "id" bigserial PRIMARY KEY NOT NULL,
  "channel" text NOT NULL,
  "payload" jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "project_docs" (
  "id" uuid PRIMARY KEY NOT NULL,
  "project_id" uuid NOT NULL,
  "title" text NOT NULL,
  "content" text NOT NULL,
  "metadata" jsonb NOT NULL,
  "embedding" vector(384),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "project_docs_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_project_docs_metadata_gin" ON "project_docs" USING GIN ("metadata");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_project_docs_embedding_hnsw" ON "project_docs" USING hnsw ("embedding" vector_l2_ops);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "hackathons" (
  "id" uuid PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "city" text NOT NULL,
  "starts_at" timestamp with time zone NOT NULL,
  "required_stack_id" integer,
  "location" geography(point, 4326) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "hackathons_required_stack_id_fkey" FOREIGN KEY ("required_stack_id") REFERENCES "stacks"("id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "hackathons_name_key" ON "hackathons" USING btree ("name");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_hackathons_location" ON "hackathons" USING GIST ("location");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "developer_locations" (
  "developer_id" uuid PRIMARY KEY NOT NULL,
  "location" geography(point, 4326) NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "developer_locations_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developers"("id") ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_developer_locations_location" ON "developer_locations" USING GIST ("location");
