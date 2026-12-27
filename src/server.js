/**
 * @file Entry point: starts the HTTP server on PORT (default 3000).
 */
import { app } from './app.js';
import { pool } from './db.js';
import { syncMatches } from './fpl.js';

const port = process.env.PORT || 3000;

app.listen(port, (err) => {
  if (err) throw err;
  console.log(`API listening on http://localhost:${port}`);
});

// Keep fixtures and results fresh: on startup, then every 6 hours.
// A failure is logged and retried next time; the API keeps serving stored data.
async function sync() {
  try {
    console.log(`Synced ${await syncMatches(pool)} fixtures`);
  } catch (err) {
    console.error('Fixture sync failed:', err.message);
  }
}
sync();
setInterval(sync, 6 * 60 * 60 * 1000);
