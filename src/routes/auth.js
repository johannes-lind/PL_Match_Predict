import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db.js';
import { endSession, hashPassword, requireAuth, startSession, verifyPassword } from '../auth.js';

export const authRouter = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
// Checked when the email is unknown, so both failures take about as long.
const dummyHash = await hashPassword('not-a-real-password');

const isString = (value) => typeof value === 'string';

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
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Username or email is already taken' });
    }
    throw err;
  }
  await startSession(res, user.id);
  res.status(201).json({ user });
});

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
  const { password_hash, ...user } = rows[0];
  await startSession(res, user.id);
  res.json({ user });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.post('/logout', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});
