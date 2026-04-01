import { sql } from 'drizzle-orm';
import { customType, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { projects } from './00-core';
import { VECTOR_DIMENSION } from './03-vector';

const pgVector = customType<{ data: string }>({
  dataType() {
    return `vector(${VECTOR_DIMENSION})`;
  }
});

// Document table with JSONB metadata for flexible nested data and pgvector embedding for similarity search
export const projectDocs = pgTable('project_docs', {
  id: uuid('id').primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  metadata: jsonb('metadata').notNull(),
  embedding: pgVector('embedding'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (table) => [
  // Expression index on a JSONB nested path — speeds up queries that filter on metadata->'repo'->>'name'
  index('idx_project_docs_repo_name').on(sql`(${table.metadata}->'repo'->>'name')`),
]);
