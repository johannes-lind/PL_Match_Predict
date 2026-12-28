/**
 * @file Password hashing and cookie-based sessions stored in PostgreSQL.
 */
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pool } from './db.js';

const scryptAsync = promisify(scrypt);
const COOKIE = 'session';
// Session lifetime: 30 days, in milliseconds.
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;
// httpOnly hides the cookie from scripts, sameSite limits cross-site requests,
// and secure (in production, unless turned off) restricts it to HTTPS.
const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  // COOKIE_SECURE=false allows plain http://localhost in the Docker setup.
  secure: process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE !== 'false',
  path: '/',
};

// scrypt cost recommended by OWASP: N=2^17, r=8, p=1 (about 128 MiB per hash).
const COST = 2 ** 17;
// Node's default, used by hashes saved before the cost was raised.
const LEGACY_COST = 2 ** 14;

const derive = (password, salt, N) =>
  scryptAsync(password, salt, 64, { N, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });

/**
 * Hashes a password with scrypt and a random salt.
 * @param {string} password
 * @returns {Promise<string>} "scrypt:cost:salt:key"
 */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return `scrypt:${COST}:${salt.toString('hex')}:${key.toString('hex')}`;
}

/**
 * Compares a password with a stored hash in constant time. Also accepts the
 * older "salt:key" format.
 * @param {string} password
 * @param {string} stored
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, stored) {
  const parts = stored.split(':');
  const [cost, salt, key] = parts.length === 4 ? parts.slice(1) : [LEGACY_COST, ...parts];
  const expected = Buffer.from(key, 'hex');
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex'), Number(cost)), expected);
}

/** True if a stored hash should be replaced with a stronger one. */
export const needsRehash = (stored) => !stored.startsWith(`scrypt:${COST}:`);

// Only a hash of the token is stored, so a leaked table can't be used to log in.
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

/**
 * Reads the session token from the Cookie header.
 * @returns {string|undefined}
 */
function readToken(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)session=([a-f0-9]{64})/)?.[1];
}

/**
 * Creates a session, sets its cookie and removes expired sessions.
 * @param {import("express").Response} res
 * @param {number} userId
 */
export async function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  await pool.query('DELETE FROM sessions WHERE expires_at < now()');
  await pool.query(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
    [hashToken(token), userId, new Date(Date.now() + MAX_AGE)],
  );
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: MAX_AGE });
}

/**
 * Deletes the current session, if any, and clears the cookie.
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 */
export async function endSession(req, res) {
  const token = readToken(req);
  if (token) {
    await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }
  res.clearCookie(COOKIE, cookieOptions);
}

/**
 * Middleware for protected routes. Sets req.user ({ id, username, email }),
 * or responds 401 if there is no valid session.
 */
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
