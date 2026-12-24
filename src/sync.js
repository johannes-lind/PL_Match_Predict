/** @file One-off import of fixtures and results (npm run sync). */
import { pool } from './db.js';
import { syncMatches } from './fpl.js';

try {
  console.log(`Synced ${await syncMatches(pool)} fixtures`);
} finally {
  await pool.end();
}
