/** @file HTTP tests for the API routes, with a fake database. */
import { scryptSync } from 'node:crypto';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { hashPassword } from '../src/auth.js';
import { pool } from '../src/db.js';

vi.mock('../src/db.js', () => ({ pool: { query: vi.fn() } }));

// Note: the rate limiter allows 20 register/login requests per test file.
const user = { id: 1, username: 'test_user', email: 'a@b.com' };
const valid = { username: 'test_user', email: 'a@b.com', password: 'password123' };

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  pool.query.mockReset();
});

describe('health', () => {
  it('reports the server as running', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
  });

  it('responds 503 when the database is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    pool.query.mockRejectedValue(new Error('down'));
    await request(app).get('/api/health/db').expect(503);
  });
});

describe('POST /api/auth/register', () => {
  const register = (body) => request(app).post('/api/auth/register').send(body);

  it.each([
    ['username', 'ab'],
    ['email', 'not-an-email'],
    ['password', 'short'],
  ])('rejects an invalid %s', async (field, value) => {
    await register({ ...valid, [field]: value }).expect(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  it('creates the user and sets an HTTP-only cookie', async () => {
    pool.query.mockResolvedValue({ rows: [user] });
    const res = await register(valid).expect(201);
    expect(res.body).toEqual({ user });
    expect(res.headers['set-cookie'][0]).toMatch(/^session=.*HttpOnly/);
  });

  it('responds 409 when the name or email is taken', async () => {
    pool.query.mockRejectedValue(Object.assign(new Error('duplicate'), { code: '23505' }));
    await register(valid).expect(409);
  });
});

describe('POST /api/auth/login', () => {
  const login = (password) =>
    request(app).post('/api/auth/login').send({ identifier: user.email, password });

  it('logs in without exposing the password hash', async () => {
    const password_hash = await hashPassword('password123');
    pool.query.mockResolvedValue({ rows: [{ ...user, password_hash }] });
    const res = await login('password123').expect(200);
    expect(res.body).toEqual({ user });
  });

  it('rejects an unknown email', async () => {
    pool.query.mockResolvedValue({ rows: [] });
    await login('password123').expect(401);
  });
});

describe('account security', () => {
  it('upgrades an old password hash at login', async () => {
    const salt = Buffer.alloc(16, 1);
    const password_hash = `${salt.toString('hex')}:${scryptSync('password123', salt, 64).toString('hex')}`;
    pool.query.mockResolvedValue({ rows: [{ ...user, password_hash }] });
    await request(app).post('/api/auth/login')
      .send({ identifier: user.email, password: 'password123' }).expect(200);
    const update = pool.query.mock.calls.find(([sql]) => sql.startsWith('UPDATE users'));
    expect(update[1][0]).toMatch(/^scrypt:131072:/);
  });

  it('does not delete the account with a wrong password', async () => {
    const password_hash = await hashPassword('password123');
    pool.query
      .mockResolvedValueOnce({ rows: [user] }) // session
      .mockResolvedValueOnce({ rows: [{ password_hash }] });
    await request(app).delete('/api/auth/me').set('Cookie', `session=${'a'.repeat(64)}`)
      .send({ password: 'wrong-password' }).expect(403);
    expect(pool.query).toHaveBeenCalledTimes(2);
  });
});

describe('PUT /api/auth/password', () => {
  /** Sends a change as a logged-in user whose password is "password123". */
  async function change(body) {
    const password_hash = await hashPassword('password123');
    pool.query
      .mockResolvedValueOnce({ rows: [user] }) // session
      .mockResolvedValueOnce({ rows: [{ password_hash }] })
      .mockResolvedValue({ rows: [] });
    return request(app).put('/api/auth/password')
      .set('Cookie', `session=${'a'.repeat(64)}`).send(body);
  }

  it('changes the password and issues a new session', async () => {
    const res = await change({ currentPassword: 'password123', newPassword: 'new-password1' });
    expect(res.status).toBe(204);
    expect(res.headers['set-cookie'][0]).toMatch(/^session=/);
  });

  it.each([
    ['a wrong current password', 'wrong-password', 'new-password1', 403],
    ['a short new password', 'password123', 'short', 400],
  ])('rejects %s', async (_name, currentPassword, newPassword, status) => {
    const res = await change({ currentPassword, newPassword });
    expect(res.status).toBe(status);
    expect(pool.query.mock.calls.some(([sql]) => sql.includes('UPDATE users'))).toBe(false);
  });

  it('requires login', async () => {
    await request(app).put('/api/auth/password').send({}).expect(401);
  });
});
