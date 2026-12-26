/** @file Tests for the league table. */
import { expect, it } from 'vitest';
import { buildTable } from '../src/table.js';

const match = (homeTeam, awayTeam, homeGoals, awayGoals, status = 'finished') =>
  ({ homeTeam, awayTeam, homeGoals, awayGoals, status });

it('counts finished matches and orders by points, then goal difference', () => {
  const table = buildTable([
    match('A', 'B', 3, 0),
    match('C', 'D', 1, 0),
    match('B', 'D', 2, 2),
    match('D', 'A', 5, 0, 'live'),
  ]);
  expect(table.map((t) => [t.team, t.points, t.played])).toEqual(
    [['A', 3, 1], ['C', 3, 1], ['D', 1, 2], ['B', 1, 2]]);
});
