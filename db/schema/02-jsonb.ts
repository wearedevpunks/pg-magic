import { sql } from 'drizzle-orm';
import { customType, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { projects } from './00-core';
import { VECTOR_DIMENSION } from './03-vector';

const pgVector = customType<{ data: string }>({
  dataType() {
    return `vector(${VECTOR_DIMENSION})`;
  }
});

export const projectDocs = pgTable('project_docs', {
  id: uuid('id').primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  metadata: jsonb('metadata').notNull(),
  embedding: pgVector('embedding'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (table) => [
  index('idx_project_docs_repo_name').on(sql`(${table.metadata}->'repo'->>'name')`),
]);
