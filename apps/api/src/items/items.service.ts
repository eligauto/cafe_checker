import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, or } from 'drizzle-orm';
import { currentUser } from '../auth/current-user.js';
import { cafeToday } from '../cafe-date.js';
import { DB, type Database } from '../db/database.module.js';
import { items } from '../db/schema.js';
import type { NewItem } from './new-item.js';

@Injectable()
export class ItemsService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** What is ready today, and everything still pending from any day. */
  async list() {
    const rows = await this.db
      .select()
      .from(items)
      .where(
        or(
          and(eq(items.type, 'ready'), eq(items.date, cafeToday())),
          and(eq(items.type, 'todo'), eq(items.done, false)),
        ),
      )
      .orderBy(asc(items.createdAt));
    return {
      ready: rows.filter((item) => item.type === 'ready'),
      todo: rows.filter((item) => item.type === 'todo'),
    };
  }

  async add(item: NewItem) {
    const [created] = await this.db
      .insert(items)
      .values({ ...item, date: cafeToday(), createdBy: currentUser().id })
      .returning();
    return created;
  }
}
