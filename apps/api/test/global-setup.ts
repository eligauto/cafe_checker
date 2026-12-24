import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

/** Creates the test database if it is missing and brings its schema up to date. */
export default async function setup() {
  const url = new URL(process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL);
  const name = url.pathname.slice(1);
  // Tests write and delete freely, so never point them at a real database.
  if (!/^\w+_test$/.test(name)) {
    throw new Error(`Test database name must end in "_test", got "${name}"`);
  }

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.href });
  await admin.connect();
  const found = await admin.query('select 1 from pg_database where datname = $1', [name]);
  if (found.rowCount === 0) await admin.query(`create database "${name}"`);
  await admin.end();

  const pool = new pg.Pool({ connectionString: url.href });
  await migrate(drizzle(pool), { migrationsFolder: new URL('../drizzle', import.meta.url).pathname });
  await pool.end();
}

export const DEFAULT_TEST_DATABASE_URL = 'postgres://cafe:cafe@localhost:5432/cafe_test';
