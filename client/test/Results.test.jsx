/** @file Tests for the results list, with a fake API. */
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import Results from '../src/Results.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

it('shows the prediction, result and points', async () => {
  const score = { homeGoals: 2, awayGoals: 1, yellowCards: 3, redCards: 0 };
  api.mockResolvedValue({
    results: [{ id: 1, homeTeam: 'A', awayTeam: 'B', kickoffAt: '2026-09-19T14:00:00Z',
      status: 'finished', points: 7, result: score, prediction: score }],
  });
  render(<Results />);
  expect(await screen.findByText('Points: 7')).toBeInTheDocument();
  expect(screen.getByText('Result: 2–1, 3 yellow, 0 red')).toBeInTheDocument();
});
