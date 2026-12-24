/** @file Adds made-up test matches (npm run seed). Running it again moves them back into the future. */
import { pool } from './db.js';

const matches = [
  ['test-1', 'Arsenal', 'Chelsea', 2],
  ['test-2', 'Liverpool', 'Everton', 3],
  ['test-3', 'Aston Villa', 'Newcastle United', 4],
];

for (const [id, home, away, days] of matches) {
  await pool.query(
    `INSERT INTO matches (external_id, matchweek, home_team, away_team, kickoff_at)
     VALUES ($1, 1, $2, $3, now() + make_interval(days => $4))
     ON CONFLICT (external_id) DO UPDATE SET kickoff_at = EXCLUDED.kickoff_at`,
    [id, home, away, days],
  );
}
console.log(`Seeded ${matches.length} test matches`);
await pool.end();
