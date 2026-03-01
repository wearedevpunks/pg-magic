import { customType, pgTable, text, timestamp, uuid, integer } from 'drizzle-orm/pg-core';
import { developers, stacks } from './00-core';

const geographyPoint = customType<{ data: string }>({
  dataType() {
    return 'geography(point, 4326)';
  }
});

export const hackathons = pgTable('hackathons', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  requiredStackId: integer('required_stack_id').references(() => stacks.id),
  location: geographyPoint('location').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const developerLocations = pgTable('developer_locations', {
  developerId: uuid('developer_id').primaryKey().references(() => developers.id, { onDelete: 'cascade' }),
  location: geographyPoint('location').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});
