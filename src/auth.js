import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pool } from './db.js';

const scryptAsync = promisify(scrypt);
const COOKIE = 'session';
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
};

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':').map((part) => Buffer.from(part, 'hex'));
  return timingSafeEqual(await scryptAsync(password, salt, 64), key);
}

// Only a hash of the token is stored, so a leaked table can't be used to log in.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function readToken(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)session=([a-f0-9]{64})/)?.[1];
}

export async function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  await pool.query('DELETE FROM sessions WHERE expires_at < now()');
  await pool.query(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
    [hashToken(token), userId, new Date(Date.now() + MAX_AGE)],
  );
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE });
}

export async function endSession(req, res) {
  const token = readToken(req);
  if (token) {
    await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }
  res.clearCookie(COOKIE, cookieOptions);
}

export async function requireAuth(req, res, next) {
  const token = readToken(req);
  if (token) {
    const { rows } = await pool.query(
      `SELECT u.id, u.username, u.email FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hashToken(token)],
    );
    if (rows[0]) {
      req.user = rows[0];
      return next();
    }
  }
  res.status(401).json({ error: 'Not logged in' });
}
