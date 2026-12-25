import pg from 'pg';
import setup from './global-setup.ts';

/** Leaves the browser tests' database migrated and empty. */
await setup();
const client = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
await client.connect();
await client.query('truncate table items');
await client.end();
