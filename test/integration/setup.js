/** @file Runs before each test file, ahead of its imports. */
import { afterAll, beforeEach } from 'vitest';
import { testDatabaseUrl } from './env.js';

// Must be set before src/db.js is loaded, hence the dynamic import below.
process.env.DATABASE_URL = testDatabaseUrl();
const { pool } = await import('../../src/db.js');

beforeEach(async () => {
  await pool.query('TRUNCATE users, leagues, matches, player_stats RESTART IDENTITY CASCADE');
});

afterAll(() => pool.end());
