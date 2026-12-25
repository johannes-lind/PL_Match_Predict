/** @file Account deletion against the real schema. */
import { expect, it } from 'vitest';
import { deleteAccount } from '../../src/account.js';
import { pool } from '../../src/db.js';
import { createMatch, createUser, predict, sql } from './helpers.js';

async function createLeague(name, ownerId, ...memberIds) {
  const [{ id }] = await sql(
    'INSERT INTO leagues (name, invite_code, owner_id) VALUES ($1, $1, $2) RETURNING id',
    [name, ownerId]);
  for (const userId of [ownerId, ...memberIds]) {
    await sql('INSERT INTO league_members (league_id, user_id) VALUES ($1, $2)', [id, userId]);
  }
}

it('removes the user\'s data, hands over shared leagues and leaves others alone', async () => {
  const leaver = await createUser('leaver');
  const stayer = await createUser('stayer');
  await createLeague('shared', leaver, stayer);
  await createLeague('solo', leaver);
  await createLeague('other', stayer);
  const match = await createMatch();
  await predict(leaver, match, [1, 0, 2, 0]);
  await predict(stayer, match, [2, 0, 2, 0]);
  await sql("INSERT INTO sessions VALUES ('token', $1, now() + interval '1 day')", [leaver]);

  await deleteAccount(pool, leaver);

  expect(await sql('SELECT id FROM users')).toEqual([{ id: stayer }]);
  expect(await sql('SELECT name, owner_id FROM leagues ORDER BY name')).toEqual([
    { name: 'other', owner_id: stayer },
    { name: 'shared', owner_id: stayer },
  ]);
  expect(await sql('SELECT user_id FROM predictions')).toEqual([{ user_id: stayer }]);
  expect(await sql('SELECT * FROM sessions')).toEqual([]);
});
