/** @file Tests for the login and registration form, with a fake API. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import AuthForm from '../src/AuthForm.jsx';

vi.mock('../src/api.js', () => ({ api: vi.fn() }));

// Braces matter: Vitest runs a function returned by a hook as cleanup.
beforeEach(() => {
  api.mockReset();
});

/** Fills in the login fields and submits. */
async function logIn() {
  const actor = userEvent.setup();
  await actor.type(screen.getByLabelText('Email or username'), 'a@b.com');
  await actor.type(screen.getByLabelText('Password'), 'password123');
  await actor.click(screen.getByRole('button', { name: 'Log in' }));
}

it('logs in and reports the user', async () => {
  const onLogin = vi.fn();
  api.mockResolvedValue({ user: { username: 'test' } });
  render(<AuthForm onLogin={onLogin} />);
  await logIn();
  expect(api).toHaveBeenCalledWith('/auth/login', { identifier: 'a@b.com', password: 'password123' });
  expect(onLogin).toHaveBeenCalledWith({ username: 'test' });
});

it('shows the server error', async () => {
  api.mockRejectedValue(new Error('Wrong email, username or password'));
  render(<AuthForm onLogin={vi.fn()} />);
  await logIn();
  expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email, username or password');
});

it('shows the username field when registering', async () => {
  render(<AuthForm onLogin={vi.fn()} />);
  expect(screen.queryByLabelText('Username')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Create an account' }));
  expect(screen.getByLabelText('Username')).toBeInTheDocument();
});
