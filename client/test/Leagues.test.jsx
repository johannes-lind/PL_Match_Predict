/** @file Tests for the leagues view, with a fake API. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import Leagues from '../src/Leagues.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

it('creates a league and shows it in the list', async () => {
  const league = { id: 1, name: 'Friends', inviteCode: 'ABC123' };
  api
    .mockResolvedValueOnce({ leagues: [] }) // first load
    .mockResolvedValueOnce({ league }) // create
    .mockResolvedValueOnce({ leagues: [league] }); // reload
  render(<Leagues />);
  await userEvent.type(screen.getByLabelText('New league name'), 'Friends');
  await userEvent.click(screen.getByRole('button', { name: 'Create league' }));
  expect(await screen.findByText('ABC123')).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith('/leagues', { name: 'Friends' });
});
