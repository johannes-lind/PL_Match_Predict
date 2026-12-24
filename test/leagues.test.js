/** @file HTTP tests for the league routes, with a fake database. */
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';

vi.mock('../src/db.js', () => ({ pool: { query: vi.fn() } }));

const cookie = `session=${'a'.repeat(64)}`;
const league = { id: 1, name: 'Friends', inviteCode: 'ABC123' };

/** Queues database results. The first one answers the session lookup. */
function loggedIn(...results) {
  for (const rows of [[{ id: 7, username: 'test' }], ...results]) {
    pool.query.mockResolvedValueOnce({ rows });
  }
}

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  pool.query.mockReset();
});

describe('leagues', () => {
  it('requires login', async () => {
    await request(app).get('/api/leagues').expect(401);
  });

  it('creates a league owned by the user', async () => {
    loggedIn([league]);
    await request(app).post('/api/leagues').set('Cookie', cookie)
      .send({ name: ' Friends ' }).expect(201, { league });
    expect(pool.query.mock.calls[1][1]).toEqual(['Friends', expect.stringMatching(/^[0-9A-F]{10}$/), 7]);
  });

  it('rejects a short name', async () => {
    loggedIn();
    await request(app).post('/api/leagues').set('Cookie', cookie).send({ name: 'ab' }).expect(400);
  });

  it('joins by invite code in any letter case', async () => {
    loggedIn([league], []);
    await request(app).post('/api/leagues/join').set('Cookie', cookie)
      .send({ inviteCode: 'abc123' }).expect(200);
    expect(pool.query.mock.calls[1][1]).toEqual(['ABC123']);
  });

  it('hides members from outsiders', async () => {
    loggedIn([]);
    await request(app).get('/api/leagues/1/members').set('Cookie', cookie).expect(404);
  });
});
