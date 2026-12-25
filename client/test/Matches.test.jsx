/** @file Tests for the prediction form, with a fake API. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import Matches from '../src/Matches.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

it('saves the edited prediction as numbers', async () => {
  const prediction = { homeGoals: 1, awayGoals: 1, yellowCards: 3, redCards: 0 };
  const match = { id: 5, matchweek: 18, homeTeam: 'A', awayTeam: 'B', kickoffAt: '2030-01-01T15:00:00Z', prediction };
  api.mockResolvedValueOnce({ matches: [match] }).mockResolvedValueOnce({});
  render(<Matches />);
  expect(await screen.findByRole('heading', { name: 'Gameweek 18' })).toBeInTheDocument();
  // Matches start collapsed; clicking the summary opens them.
  await userEvent.click(screen.getByText('A – B'));
  const home = await screen.findByLabelText('Home goals');
  await userEvent.clear(home);
  await userEvent.type(home, '2');
  await userEvent.click(screen.getByRole('button', { name: 'Save prediction' }));
  expect(api).toHaveBeenLastCalledWith('/matches/5/prediction', { ...prediction, homeGoals: 2 }, 'PUT');
  expect(screen.getByRole('img', { name: 'Prediction saved' })).toBeInTheDocument();
});

it('disables the form when the gameweek is locked', async () => {
  const match = { id: 5, matchweek: 18, homeTeam: 'A', awayTeam: 'B',
    kickoffAt: '2030-01-01T15:00:00Z', prediction: null, locked: true };
  api.mockResolvedValue({ matches: [match] });
  render(<Matches />);
  expect(await screen.findByLabelText('Home goals')).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Save prediction' })).toBeDisabled();
});

it('saves all zeros when nothing has been changed', async () => {
  const match = { id: 5, matchweek: 18, homeTeam: 'A', awayTeam: 'B',
    kickoffAt: '2030-01-01T15:00:00Z', prediction: null, locked: false };
  api.mockReset();
  api.mockResolvedValueOnce({ matches: [match] }).mockResolvedValueOnce({});
  render(<Matches />);
  await userEvent.click(await screen.findByText('A – B'));
  await userEvent.click(screen.getByRole('button', { name: 'Save prediction' }));
  expect(api).toHaveBeenLastCalledWith('/matches/5/prediction',
    { homeGoals: 0, awayGoals: 0, yellowCards: 0, redCards: 0 }, 'PUT');
});
