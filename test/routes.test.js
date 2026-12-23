/** @file HTTP tests for the API routes, with a fake database. */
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
    request(app).post('/api/auth/login').send({ email: user.email, password });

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
