/** @file Scoring against the real schema. */
import { expect, it } from 'vitest';
import { pool } from '../../src/db.js';
import { scorePredictions } from '../../src/scoring.js';
import { createMatch, createUser, predict, sql } from './helpers.js';

const points = async () => (await sql('SELECT points FROM predictions ORDER BY id')).map((r) => r.points);

it('scores finished matches only, and rescores a corrected result', async () => {
  const user = await createUser('player');
  const done = await createMatch({ hours: -3 });
  const upcoming = await createMatch();
  await predict(user, done, [2, 1, 3, 0]);
  await predict(user, upcoming, [2, 1, 3, 0]);
  await sql(`UPDATE matches SET status = 'finished', home_goals = 2, away_goals = 1,
    yellow_cards = 3, red_cards = 0 WHERE id = $1`, [done]);

  await scorePredictions(pool);
  expect(await points()).toEqual([7, null]);

  await sql('UPDATE matches SET home_goals = 0 WHERE id = $1', [done]);
  await scorePredictions(pool);
  expect(await points()).toEqual([2, null]);
});
