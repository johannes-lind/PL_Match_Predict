/**
 * @file Authentication routes, mounted at /api/auth.
 */
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db.js';
import { endSession, hashPassword, requireAuth, startSession, verifyPassword } from '../auth.js';

export const authRouter = Router();

// At most 20 register and login requests (combined) per IP in 15 minutes.
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
// Checked when the email is unknown, so both failures take about as long.
const dummyHash = await hashPassword('not-a-real-password');

// JSON bodies can hold any type, so check before using string methods.
const isString = (value) => typeof value === 'string';

/**
 * POST /api/auth/register. Body: { username, email, password }.
 * 201 { user } and logs in; 400 invalid input; 409 already taken; 429 rate limited.
 */
authRouter.post('/register', limiter, async (req, res) => {
  const { username, email, password } = req.body ?? {};
  if (!isString(username) || !/^\w{3,30}$/.test(username)) {
    return res.status(400).json({ error: 'Username must be 3-30 letters, digits or _' });
  }
  if (!isString(email) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email' });
  }
  if (!isString(password) || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Password must be 8-128 characters' });
  }

  let user;
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3)
       RETURNING id, username, email`,
      [username, email, await hashPassword(password)],
    );
    user = rows[0];
  } catch (err) {
    // PostgreSQL unique violation.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Username or email is already taken' });
    }
    throw err;
  }
  await startSession(res, user.id);
  res.status(201).json({ user });
});

/**
 * POST /api/auth/login. Body: { email, password }.
 * 200 { user }; 400 missing fields; 401 wrong credentials; 429 rate limited.
 */
authRouter.post('/login', limiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isString(email) || !isString(password) || password.length > 128) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const { rows } = await pool.query(
    'SELECT id, username, email, password_hash FROM users WHERE lower(email) = lower($1)',
    [email],
  );
  const ok = await verifyPassword(password, rows[0]?.password_hash ?? dummyHash);
  if (!rows[0] || !ok) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  // Never send the password hash to the client.
  const { password_hash, ...user } = rows[0];
  await startSession(res, user.id);
  res.json({ user });
});

/**
 * GET /api/auth/me. 200 { user }; 401 if not logged in.
 */
authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

/**
 * POST /api/auth/logout. Always 204.
 */
authRouter.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});
