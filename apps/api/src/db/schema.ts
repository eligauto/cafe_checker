import { boolean, date, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const itemType = pgEnum('item_type', ['ready', 'todo']);

export const items = pgTable('items', {
  id: uuid().primaryKey().defaultRandom(),
  type: itemType().notNull(),
  text: text().notNull(),
  qty: text(),
  /** Calendar day in the café time zone, set by the API. */
  date: date().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  done: boolean().notNull().default(false),
  doneAt: timestamp('done_at', { withTimezone: true }),
  createdBy: text('created_by'),
  doneBy: text('done_by'),
});
