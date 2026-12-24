/** @file Tests for the leagues view, with a fake API. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import Leagues from '../src/Leagues.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

it('creates a league and shows it in the list', async () => {
  const league = { id: 1, name: 'Friends', inviteCode: 'ABC123' };
  let created = false;
  api.mockImplementation(async (path, body) => {
    if (body) created = true;
    if (path.endsWith('/members')) return { members: [{ id: 1, username: 'test', points: 7 }] };
    return { leagues: created ? [league] : [] };
  });
  render(<Leagues />);
  await userEvent.type(screen.getByLabelText('New league name'), 'Friends');
  await userEvent.click(screen.getByRole('button', { name: 'Create league' }));
  expect(await screen.findByText('ABC123')).toBeInTheDocument();
  expect(api).toHaveBeenCalledWith('/leagues', { name: 'Friends' });
  expect(await screen.findByRole('cell', { name: '7' })).toBeInTheDocument();
});
