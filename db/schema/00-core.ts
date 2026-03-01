import { pgTable, uuid, text, timestamp, serial, primaryKey, integer, uniqueIndex } from 'drizzle-orm/pg-core';

export const developers = pgTable('developers', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  homeCity: text('home_city').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (t) => [uniqueIndex('developers_email_key').on(t.email)]);

export const stacks = pgTable('stacks', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (t) => [uniqueIndex('stacks_name_key').on(t.name)]);

export const projects = pgTable('projects', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  summary: text('summary').notNull(),
  status: text('status').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, (t) => [uniqueIndex('projects_name_key').on(t.name)]);

export const developerStacks = pgTable(
  'developer_stacks',
  {
    developerId: uuid('developer_id').notNull().references(() => developers.id, { onDelete: 'cascade' }),
    stackId: integer('stack_id').notNull().references(() => stacks.id, { onDelete: 'cascade' }),
    level: text('level').notNull()
  },
  (t) => [primaryKey({ columns: [t.developerId, t.stackId] })]
);

export const projectStacks = pgTable(
  'project_stacks',
  {
    projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    stackId: integer('stack_id').notNull().references(() => stacks.id, { onDelete: 'cascade' })
  },
  (t) => [primaryKey({ columns: [t.projectId, t.stackId] })]
);

export const projectMembers = pgTable(
  'project_members',
  {
    projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    developerId: uuid('developer_id').notNull().references(() => developers.id, { onDelete: 'cascade' }),
    role: text('role').notNull()
  },
  (t) => [primaryKey({ columns: [t.projectId, t.developerId] })]
);
