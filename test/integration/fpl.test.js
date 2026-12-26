/** @file Fixture import into the real schema, with a fake FPL API. */
import { beforeEach, expect, it, vi } from 'vitest';
import { pool } from '../../src/db.js';
import { syncMatches } from '../../src/fpl.js';
import { createUser, predict, sql } from './helpers.js';

const fixture = {
  code: 100, event: 17, kickoff_time: '2030-01-01T15:00:00Z', team_h: 1, team_a: 2,
  team_h_score: null, team_a_score: null, started: false, finished: false, stats: [],
};
let current;

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  current = fixture;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => ({
    ok: true,
    json: async () => (url.includes('bootstrap')
      ? { teams: [{ id: 1, name: 'Arsenal' }, { id: 2, name: 'Chelsea' }] }
      : [current]),
  }));
});

const matches = () => sql('SELECT status, matchweek, home_team, home_goals, yellow_cards FROM matches');

it('inserts, updates without duplicating, and scores the result', async () => {
  await syncMatches(pool);
  expect(await matches()).toEqual([
    { status: 'scheduled', matchweek: 17, home_team: 'Arsenal', home_goals: null, yellow_cards: null },
  ]);
  const [{ id }] = await sql('SELECT id FROM matches');
  await predict(await createUser('player'), id, [2, 1, 1, 0]);

  current = {
    ...fixture, started: true, finished: true, team_h_score: 2, team_a_score: 1,
    stats: [{ identifier: 'yellow_cards', h: [{ value: 1 }], a: [] }],
  };
  await syncMatches(pool);
  expect(await matches()).toEqual([
    { status: 'finished', matchweek: 17, home_team: 'Arsenal', home_goals: 2, yellow_cards: 1 },
  ]);
  expect(await sql('SELECT points FROM predictions')).toEqual([{ points: 7 }]);
});

it('marks a fixture that lost its date as postponed', async () => {
  await syncMatches(pool);
  current = { ...fixture, event: null, kickoff_time: null };
  await syncMatches(pool);
  expect((await matches())[0].status).toBe('postponed');
});

it('stores player totals and updates them on the next sync', async () => {
  const player = { id: 9, web_name: 'Striker', team: 1, goals_scored: 3, assists: 1 };
  const respond = (goals) => fetch.mockImplementation(async (url) => ({
    ok: true,
    json: async () => (url.includes('bootstrap')
      ? { teams: [{ id: 1, name: 'Arsenal' }], elements: [{ ...player, goals_scored: goals }] }
      : []),
  }));
  respond(3);
  await syncMatches(pool);
  respond(4);
  await syncMatches(pool);
  expect(await sql('SELECT name, team, goals FROM player_stats'))
    .toEqual([{ name: 'Striker', team: 'Arsenal', goals: 4 }]);
});
