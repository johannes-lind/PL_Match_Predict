/** @file Tests for account deletion, with a fake API. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import Account from '../src/Account.jsx';
import { api } from '../src/api.js';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

it('deletes only after the confirmation is ticked', async () => {
  const onDeleted = vi.fn();
  render(<Account onDeleted={onDeleted} />);
  await userEvent.type(screen.getByLabelText('Password'), 'password123');
  const button = screen.getByRole('button', { name: 'Delete my account' });
  await userEvent.click(button);
  expect(api).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('checkbox'));
  await userEvent.click(button);
  expect(api).toHaveBeenCalledWith('/auth/me', { password: 'password123' }, 'DELETE');
  expect(onDeleted).toHaveBeenCalled();
});
