/** @file Checks that the rules page agrees with the scoring code. */
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { POINTS } from '../../src/scoring.js';
import Rules from '../src/Rules.jsx';

it('lists the same points that the backend awards', () => {
  render(<Rules />);
  const shown = screen.getAllByRole('row').slice(1).map((row) => Number(row.lastChild.textContent));
  expect(shown).toEqual([POINTS.outcome, POINTS.exactScore, POINTS.yellowCards, POINTS.redCards]);
});
