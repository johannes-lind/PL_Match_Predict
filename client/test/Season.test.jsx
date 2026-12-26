/** @file Tests for the season page, with a fake API. */
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import Season from '../src/Season.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

it('shows the title, last results and top scorers', async () => {
  api.mockResolvedValue({
    table: [],
    topScorers: [{ id: 1, name: 'Striker', team: 'A', total: 12 }],
    topAssists: [],
    lastGameweek: { matchweek: 17, matches: [{ id: 1, homeTeam: 'A', awayTeam: 'B', homeGoals: 2, awayGoals: 0 }] },
    totals: { played: 170, goals: 480, yellowCards: 600, redCards: 20 },
  });
  render(<Season />);
  expect(screen.getByRole('heading', { name: 'Premier League 2026-2027' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Gameweek 17 results' })).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: 'Striker' })).toBeInTheDocument();
});
