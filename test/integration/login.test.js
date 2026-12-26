/** @file Unique accounts and logging in, through the real API and database. */
import request from 'supertest';
import { beforeEach, expect, it } from 'vitest';
import { app } from '../../src/app.js';

const account = { username: 'Player', email: 'Player@Test.com', password: 'password123' };
const register = (change) => request(app).post('/api/auth/register').send({ ...account, ...change });

beforeEach(async () => {
  await register().expect(201);
});

it.each([
  ['username in another letter case', { username: 'PLAYER', email: 'other@test.com' }],
  ['email in another letter case', { username: 'other', email: 'player@test.com' }],
])('refuses a taken %s', async (_name, change) => {
  await register(change).expect(409);
});

it.each(['player', 'PLAYER@test.com'])('logs in with %s', async (identifier) => {
  const res = await request(app).post('/api/auth/login')
    .send({ identifier, password: account.password }).expect(200);
  expect(res.body.user.username).toBe('Player');
});
