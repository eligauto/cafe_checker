import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { afterAll, expect, it } from 'vitest';
import { config } from '../src/config.js';

const pool = new pg.Pool({ connectionString: config.databaseUrl });

afterAll(() => pool.end());

it('runs against the test database, with the schema applied', async () => {
  const { rows } = await drizzle(pool).execute(
    sql`select current_database() as name, to_regclass('public.items')::text as items`,
  );
  expect(rows[0]).toEqual({ name: 'cafe_test', items: 'items' });
});
