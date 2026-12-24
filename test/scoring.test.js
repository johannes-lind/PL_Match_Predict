/** @file Tests for the point rules. */
import { expect, it } from 'vitest';
import { scorePrediction } from '../src/scoring.js';

const result = { homeGoals: 2, awayGoals: 1, yellowCards: 3, redCards: 0 };

it.each([
  ['everything right', {}, 7],
  ['right outcome, wrong score', { homeGoals: 3 }, 5],
  ['wrong outcome', { homeGoals: 0 }, 2],
  ['nothing right', { homeGoals: 0, yellowCards: 1, redCards: 1 }, 0],
])('%s', (_name, change, points) => {
  expect(scorePrediction({ ...result, ...change }, result)).toBe(points);
});
