/**
 * @file Authentication routes, mounted at /api/auth.
 */
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { pool } from '../db.js';
import { deleteAccount } from '../account.js';
import {
  endSession, hashPassword, needsRehash, requireAuth, startSession, verifyPassword,
} from '../auth.js';

export const authRouter = Router();

// At most 20 register, login, password change and account deletion requests (combined) per IP in 15 minutes.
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
 * POST /api/auth/login. Body: { identifier, password }, where identifier
 * is an email or a username.
 * 200 { user }; 400 missing fields; 401 wrong credentials; 429 rate limited.
 */
authRouter.post('/login', limiter, async (req, res) => {
  const { identifier, password } = req.body ?? {};
  if (!isString(identifier) || !isString(password) || password.length > 128) {
    return res.status(400).json({ error: 'Email or username and password are required' });
  }
  // Usernames can't contain "@" and emails must, so at most one account matches.
  const { rows } = await pool.query(
    `SELECT id, username, email, password_hash FROM users
     WHERE lower(email) = lower($1) OR lower(username) = lower($1)`,
    [identifier],
  );
  const ok = await verifyPassword(password, rows[0]?.password_hash ?? dummyHash);
  if (!rows[0] || !ok) {
    return res.status(401).json({ error: 'Wrong email, username or password' });
  }
  // Upgrade older hashes now that we have the plain password.
  if (needsRehash(rows[0].password_hash)) {
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2',
      [await hashPassword(password), rows[0].id]);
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

/**
 * DELETE /api/auth/me. Body: { password }. Permanently deletes the account.
 * 204 deleted; 401 not logged in; 403 wrong password; 429 rate limited.
 */
authRouter.delete('/me', limiter, requireAuth, async (req, res) => {
  const { password } = req.body ?? {};
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!isString(password) || password.length > 128
      || !(await verifyPassword(password, rows[0].password_hash))) {
    return res.status(403).json({ error: 'Wrong password' });
  }
  await deleteAccount(pool, req.user.id);
  await endSession(req, res);
  res.status(204).end();
});

/**
 * PUT /api/auth/password. Body: { currentPassword, newPassword }.
 * Also ends every other session of the user.
 * 204 changed; 400 invalid new password; 401 not logged in; 403 wrong current password; 429.
 */
authRouter.put('/password', limiter, requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!isString(newPassword) || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ error: 'New password must be 8-128 characters' });
  }
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!isString(currentPassword) || currentPassword.length > 128
      || !(await verifyPassword(currentPassword, rows[0].password_hash))) {
    return res.status(403).json({ error: 'Wrong current password' });
  }
  // One statement, so the password never changes without old sessions being removed.
  await pool.query(
    `WITH changed AS (UPDATE users SET password_hash = $1 WHERE id = $2)
     DELETE FROM sessions WHERE user_id = $2`,
    [await hashPassword(newPassword), req.user.id],
  );
  // Keep this device logged in with a fresh session.
  await startSession(res, req.user.id);
  res.status(204).end();
});
