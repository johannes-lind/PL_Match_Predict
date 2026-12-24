/** @file League routes, mounted at /api/leagues. All require a logged-in user. */
import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuth } from '../auth.js';
import { pool } from '../db.js';

export const leaguesRouter = Router();
leaguesRouter.use(requireAuth);

// Slows down guessing of invite codes.
const joinLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

/** GET /api/leagues. 200 { leagues } that the user belongs to. */
leaguesRouter.get('/', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT l.id, l.name, l.invite_code AS "inviteCode"
     FROM leagues l JOIN league_members m ON m.league_id = l.id
     WHERE m.user_id = $1 ORDER BY l.name`,
    [req.user.id],
  );
  res.json({ leagues: rows });
});

/** POST /api/leagues. Body: { name }. 201 { league }; 400 invalid name. */
leaguesRouter.post('/', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (name.length < 3 || name.length > 50) {
    return res.status(400).json({ error: 'League name must be 3-50 characters' });
  }
  const inviteCode = randomBytes(5).toString('hex').toUpperCase();
  // One statement, so a league is never created without its owner as a member.
  const { rows } = await pool.query(
    `WITH league AS (
       INSERT INTO leagues (name, invite_code, owner_id) VALUES ($1, $2, $3)
       RETURNING id, name, invite_code, owner_id
     ), member AS (
       INSERT INTO league_members (league_id, user_id) SELECT id, owner_id FROM league
     )
     SELECT id, name, invite_code AS "inviteCode" FROM league`,
    [name, inviteCode, req.user.id],
  );
  res.status(201).json({ league: rows[0] });
});

/** POST /api/leagues/join. Body: { inviteCode }. 200 { league }; 404 unknown code. */
leaguesRouter.post('/join', joinLimiter, async (req, res) => {
  const code = typeof req.body?.inviteCode === 'string' ? req.body.inviteCode.trim().toUpperCase() : '';
  const { rows } = await pool.query(
    'SELECT id, name, invite_code AS "inviteCode" FROM leagues WHERE invite_code = $1',
    [code],
  );
  if (!rows[0]) return res.status(404).json({ error: 'No league with that invite code' });
  // Joining a league you are already in does nothing.
  await pool.query(
    'INSERT INTO league_members (league_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
    [rows[0].id, req.user.id],
  );
  res.json({ league: rows[0] });
});

/** GET /api/leagues/:id/members. 200 { members } with points, highest first; 404 if the user is not a member. */
leaguesRouter.get('/:id/members', async (req, res) => {
  // Digits only, and short enough to fit a PostgreSQL integer.
  if (!/^\d{1,9}$/.test(req.params.id)) return res.status(404).json({ error: 'League not found' });
  const { rows } = await pool.query(
    `SELECT u.id, u.username, COALESCE(SUM(p.points), 0)::int AS points
     FROM league_members m JOIN users u ON u.id = m.user_id
     LEFT JOIN predictions p ON p.user_id = u.id
     WHERE m.league_id = $1 AND EXISTS (
       SELECT 1 FROM league_members WHERE league_id = $1 AND user_id = $2
     )
     GROUP BY u.id
     ORDER BY points DESC, u.username`,
    [req.params.id, req.user.id],
  );
  if (!rows.length) return res.status(404).json({ error: 'League not found' });
  res.json({ members: rows });
});
