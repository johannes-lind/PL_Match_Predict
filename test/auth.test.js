/** @file Unit tests for password hashing and the requireAuth middleware. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hashPassword, requireAuth, verifyPassword } from '../src/auth.js';
import { pool } from '../src/db.js';

// Replace the database with a fake, so no PostgreSQL is needed.
vi.mock('../src/db.js', () => ({ pool: { query: vi.fn() } }));

/** Minimal stand-in for an Express response. */
const fakeResponse = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });
const cookie = `session=${'a'.repeat(64)}`;

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  pool.query.mockReset();
});

describe('password hashing', () => {
  it('accepts the right password and rejects a wrong one', async () => {
    const stored = await hashPassword('password123');
    expect(await verifyPassword('password123', stored)).toBe(true);
    expect(await verifyPassword('password124', stored)).toBe(false);
  });

  it('salts each hash differently', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });
});

describe('requireAuth', () => {
  it('responds 401 without a cookie, without querying', async () => {
    const res = fakeResponse();
    const next = vi.fn();
    await requireAuth({ headers: {} }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('responds 401 for an unknown or expired session', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    const res = fakeResponse();
    await requireAuth({ headers: { cookie } }, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('sets req.user for a valid session', async () => {
    const user = { id: 1, username: 'test', email: 'a@b.com' };
    pool.query.mockResolvedValue({ rows: [user] });
    const req = { headers: { cookie } };
    const next = vi.fn();
    await requireAuth(req, fakeResponse(), next);
    expect(req.user).toEqual(user);
    expect(next).toHaveBeenCalled();
  });
});
