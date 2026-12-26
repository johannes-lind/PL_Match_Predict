/** @file Season statistics, mounted at /api/season. Requires login. */
import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { pool } from '../db.js';
import { buildTable } from '../table.js';

export const seasonRouter = Router();
seasonRouter.use(requireAuth);

/** The ten players with the most goals or assists. column is never user input. */
const top = async (column) => (await pool.query(
  `SELECT id, name, team, ${column} AS total FROM player_stats
   WHERE ${column} > 0 ORDER BY ${column} DESC, name LIMIT 10`,
)).rows;

/**
 * GET /api/season. 200 { table, topScorers, topAssists, lastGameweek, totals }.
 * lastGameweek is the latest one with every non-postponed match finished, or null.
 */
seasonRouter.get('/', async (req, res) => {
  const { rows: matches } = await pool.query(
    `SELECT id, matchweek, home_team AS "homeTeam", away_team AS "awayTeam", status,
       home_goals AS "homeGoals", away_goals AS "awayGoals",
       yellow_cards AS "yellowCards", red_cards AS "redCards"
     FROM matches ORDER BY kickoff_at, id`,
  );
  const played = matches.filter((m) => m.status === 'finished');
  const unfinished = new Set(
    matches.filter((m) => ['scheduled', 'live'].includes(m.status)).map((m) => m.matchweek));
  const complete = played.map((m) => m.matchweek).filter((week) => !unfinished.has(week));
  const last = complete.length ? Math.max(...complete) : null;
  const sum = (key) => played.reduce((total, m) => total + m[key], 0);

  res.json({
    table: buildTable(matches),
    topScorers: await top('goals'),
    topAssists: await top('assists'),
    lastGameweek: last && { matchweek: last, matches: played.filter((m) => m.matchweek === last) },
    totals: {
      played: played.length,
      goals: sum('homeGoals') + sum('awayGoals'),
      yellowCards: sum('yellowCards'),
      redCards: sum('redCards'),
    },
  });
});
