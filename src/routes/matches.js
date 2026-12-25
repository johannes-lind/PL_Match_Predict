/** @file Match and prediction routes, mounted at /api/matches. All require login. */
import { Router } from 'express';
import { requireAuth } from '../auth.js';
import { pool } from '../db.js';

export const matchesRouter = Router();
matchesRouter.use(requireAuth);

const FIELDS = ['homeGoals', 'awayGoals', 'yellowCards', 'redCards'];
/** SQL that is true once any match in the same gameweek as alias m has kicked off. */
const GAMEWEEK_STARTED = `EXISTS (SELECT 1 FROM matches f WHERE f.matchweek = m.matchweek
  AND f.kickoff_at <= now() AND f.status <> 'postponed')`;
const PREDICTION = `home_goals AS "homeGoals", away_goals AS "awayGoals",
  yellow_cards AS "yellowCards", red_cards AS "redCards"`;

/** GET /api/matches. 200 { matches }: all matches of the gameweek that has the next
 * kickoff, each with the user's prediction (or null) and locked (predictions closed). */
matchesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT m.id, m.matchweek, m.home_team AS "homeTeam", m.away_team AS "awayTeam",
       m.kickoff_at AS "kickoffAt",
       ${GAMEWEEK_STARTED} AS locked,
       (SELECT row_to_json(p) FROM (
          SELECT ${PREDICTION} FROM predictions WHERE match_id = m.id AND user_id = $1
        ) p) AS prediction
     FROM matches m
     WHERE m.status <> 'postponed'
       AND m.matchweek = (
         SELECT matchweek FROM matches
         WHERE status = 'scheduled' AND kickoff_at > now()
         ORDER BY kickoff_at LIMIT 1
       )
     ORDER BY m.kickoff_at, m.id`,
    [req.user.id],
  );
  res.json({ matches: rows });
});

/**
 * GET /api/matches/results. 200 { results }: the user's predictions on matches
 * that have kicked off, newest first (at most 50). points is null until scored.
 */
matchesRouter.get('/results', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT m.id, m.home_team AS "homeTeam", m.away_team AS "awayTeam",
       m.kickoff_at AS "kickoffAt", m.status, p.points,
       json_build_object('homeGoals', m.home_goals, 'awayGoals', m.away_goals,
         'yellowCards', m.yellow_cards, 'redCards', m.red_cards) AS result,
       json_build_object('homeGoals', p.home_goals, 'awayGoals', p.away_goals,
         'yellowCards', p.yellow_cards, 'redCards', p.red_cards) AS prediction
     FROM predictions p JOIN matches m ON m.id = p.match_id
     WHERE p.user_id = $1 AND m.kickoff_at <= now()
     ORDER BY m.kickoff_at DESC, m.id
     LIMIT 50`,
    [req.user.id],
  );
  res.json({ results: rows });
});

/**
 * PUT /api/matches/:id/prediction. Body: { homeGoals, awayGoals, yellowCards, redCards }.
 * Creates or replaces the user's prediction.
 * 200 { prediction }; 400 invalid numbers; 409 match not found or closed.
 * A whole gameweek closes when its first match kicks off.
 */
matchesRouter.put('/:id/prediction', async (req, res) => {
  const values = FIELDS.map((field) => req.body?.[field]);
  if (!values.every((v) => Number.isInteger(v) && v >= 0 && v <= 99)) {
    return res.status(400).json({ error: 'Each value must be a whole number from 0 to 99' });
  }
  const closed = () => res.status(409).json({ error: 'Predictions are closed for this match' });
  if (!/^\d{1,9}$/.test(req.params.id)) return closed();

  // The deadline check is part of the insert, using the database clock.
  const { rows } = await pool.query(
    `INSERT INTO predictions (user_id, match_id, home_goals, away_goals, yellow_cards, red_cards)
     SELECT $1::int, id, $3::smallint, $4::smallint, $5::smallint, $6::smallint
     FROM matches m WHERE id = $2 AND status = 'scheduled' AND kickoff_at > now()
       AND NOT ${GAMEWEEK_STARTED}
     ON CONFLICT (user_id, match_id) DO UPDATE SET
       home_goals = EXCLUDED.home_goals, away_goals = EXCLUDED.away_goals,
       yellow_cards = EXCLUDED.yellow_cards, red_cards = EXCLUDED.red_cards,
       updated_at = now()
     RETURNING ${PREDICTION}`,
    [req.user.id, req.params.id, ...values],
  );
  if (!rows[0]) return closed();
  res.json({ prediction: rows[0] });
});
