/** @file The prediction deadline, through the real API and database. */
import request from 'supertest';
import { beforeEach, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { createMatch, sql } from './helpers.js';

let agent; // keeps the session cookie between requests

beforeEach(async () => {
  agent = request.agent(app);
  await agent.post('/api/auth/register')
    .send({ username: 'player', email: 'p@test.com', password: 'password123' })
    .expect(201);
});

const save = (id, homeGoals) => agent.put(`/api/matches/${id}/prediction`)
  .send({ homeGoals, awayGoals: 0, yellowCards: 0, redCards: 0 });

const kickOff = (id) => sql(
  "UPDATE matches SET kickoff_at = now() - interval '1 minute' WHERE id = $1", [id]);

it('closes the whole gameweek at its first kickoff, but no other gameweek', async () => {
  const first = await createMatch({ matchweek: 1, hours: 1 });
  const later = await createMatch({ matchweek: 1, hours: 48 });
  const nextWeek = await createMatch({ matchweek: 2, hours: 200 });
  await save(later, 1).expect(200);

  await kickOff(first);

  await save(first, 2).expect(409);
  await save(later, 2).expect(409);
  await save(nextWeek, 2).expect(200);
  // The rejected change must not have been stored.
  expect(await sql('SELECT home_goals FROM predictions WHERE match_id = $1', [later]))
    .toEqual([{ home_goals: 1 }]);
});

it('is not triggered by a postponed match', async () => {
  await createMatch({ matchweek: 1, hours: -5, status: 'postponed' });
  const match = await createMatch({ matchweek: 1 });
  await save(match, 1).expect(200);
});
