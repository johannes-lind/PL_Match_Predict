/** @file HTTP tests for the match routes, with a fake database. */
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { pool } from '../src/db.js';

vi.mock('../src/db.js', () => ({ pool: { query: vi.fn() } }));

const prediction = { homeGoals: 2, awayGoals: 1, yellowCards: 3, redCards: 0 };

/** Sends a prediction as a logged-in user. The first database result is the session. */
function save(body, rows = []) {
  pool.query
    .mockResolvedValueOnce({ rows: [{ id: 7 }] })
    .mockResolvedValueOnce({ rows });
  return request(app).put('/api/matches/1/prediction')
    .set('Cookie', `session=${'a'.repeat(64)}`).send(body);
}

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  pool.query.mockReset();
});

describe('predictions', () => {
  it('saves a valid prediction', async () => {
    await save(prediction, [prediction]).expect(200, { prediction });
    expect(pool.query.mock.calls[1][1]).toEqual([7, '1', 2, 1, 3, 0]);
  });

  it.each([-1, 1.5, 100, '2', undefined])('rejects %s as a value', async (value) => {
    await save({ ...prediction, homeGoals: value }).expect(400);
  });

  it('responds 409 when the match is closed', async () => {
    await save(prediction).expect(409);
  });
});

describe('results', () => {
  it('returns only the logged-in user\'s results', async () => {
    pool.query
      .mockResolvedValueOnce({ rows: [{ id: 7 }] }) // session
      .mockResolvedValueOnce({ rows: [] });
    await request(app).get('/api/matches/results')
      .set('Cookie', `session=${'a'.repeat(64)}`).expect(200, { results: [] });
    expect(pool.query.mock.calls[1][1]).toEqual([7]);
  });
});
