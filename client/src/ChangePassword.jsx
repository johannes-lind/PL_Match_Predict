/** @file Password change form, shown on the Account page. */
import { useState } from 'react';
import { api } from './api.js';

const FIELDS = [
  ['currentPassword', 'Current password', 'current-password'],
  ['newPassword', 'New password', 'new-password'],
  ['repeatPassword', 'Repeat new password', 'new-password'],
];

/** The new password is typed twice to catch typing mistakes. */
export default function ChangePassword() {
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { repeatPassword, ...body } = Object.fromEntries(new FormData(form));
    setError('');
    setMessage('');
    if (body.newPassword !== repeatPassword) return setError('The new passwords do not match');
    try {
      await api('/auth/password', body, 'PUT');
      form.reset();
      setMessage('Password changed. Other devices have been logged out.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h2>Change password</h2>
      <form onSubmit={submit}>
        {FIELDS.map(([name, label, autoComplete]) => (
          <label key={name}>
            {label}
            <input name={name} type="password" required maxLength={128} autoComplete={autoComplete}
              minLength={name === 'currentPassword' ? undefined : 8} />
          </label>
        ))}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <button>Change password</button>
      </form>
    </section>
  );
}
