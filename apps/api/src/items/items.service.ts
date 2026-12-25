import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, or, sql } from 'drizzle-orm';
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

  /**
   * A quick button returns the item already there instead of repeating it.
   * Typing by hand always adds.
   */
  async add({ quick, ...item }: NewItem) {
    const date = cafeToday();
    return this.db.transaction(async (tx) => {
      if (quick) {
        // Simultaneous taps on one button wait here, so only the first inserts.
        // A unique index cannot do this: typing by hand may repeat an item.
        const key = `${item.type}:${item.text}`;
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(lower(${key})))`);
        const [existing] = await tx
          .select()
          .from(items)
          .where(
            and(
              eq(items.type, item.type),
              sql`lower(${items.text}) = lower(${item.text})`,
              // Ready items count for today only; a task counts until it is done.
              item.type === 'ready' ? eq(items.date, date) : eq(items.done, false),
            ),
          )
          .limit(1);
        if (existing) return { item: existing, created: false };
      }
      const [created] = await tx
        .insert(items)
        .values({ ...item, date, createdBy: currentUser().id })
        .returning();
      return { item: created!, created: true };
    });
  }

  /** Removing an item that is already gone is fine: another phone got there first. */
  async remove(id: string) {
    await this.db.delete(items).where(eq(items.id, id));
  }
}
