import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { config } from './config.js';

/** Applies pending migrations. Production runs this before starting the API. */
const pool = new pg.Pool({ connectionString: config.databaseUrl });
await migrate(drizzle(pool), {
  migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url)),
});
await pool.end();
