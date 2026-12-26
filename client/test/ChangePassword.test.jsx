/** @file Tests for the password form, with a fake API. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import ChangePassword from '../src/ChangePassword.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  api.mockReset();
});

/** Fills in the form and submits it. */
async function submit(repeat) {
  render(<ChangePassword />);
  await userEvent.type(screen.getByLabelText('Current password'), 'password123');
  await userEvent.type(screen.getByLabelText('New password'), 'new-password1');
  await userEvent.type(screen.getByLabelText('Repeat new password'), repeat);
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
}

it('sends the change and confirms it', async () => {
  await submit('new-password1');
  expect(api).toHaveBeenCalledWith('/auth/password',
    { currentPassword: 'password123', newPassword: 'new-password1' }, 'PUT');
  expect(screen.getByRole('status')).toHaveTextContent('Password changed');
});

it('does not send mismatching passwords', async () => {
  await submit('something-else');
  expect(api).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent('do not match');
});
