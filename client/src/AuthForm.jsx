/**
 * @file Login and registration form.
 */
import { useState } from 'react';
import { api } from './api.js';

/**
 * One form that switches between logging in and registering.
 * @param {object} props
 * @param {(user: object) => void} props.onLogin Called with the user on success
 */
export default function AuthForm({ onLogin }) {
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      const { user } = await api(`/auth/${registering ? 'register' : 'login'}`, values);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>{registering ? 'Create account' : 'Log in'}</h2>
      {registering && (
        <label>
          Username
          <input name="username" required minLength={3} maxLength={30} pattern="\w+" autoComplete="username" />
        </label>
      )}
      {registering ? (
        <label key="email">
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
      ) : (
        <label key="identifier">
          Email or username
          <input name="identifier" required autoComplete="username" />
        </label>
      )}
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={registering ? 8 : undefined}
          maxLength={128}
          autoComplete={registering ? 'new-password' : 'current-password'}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy}>{registering ? 'Register' : 'Log in'}</button>
      <button type="button" className="link" onClick={() => { setRegistering(!registering); setError(''); }}>
        {registering ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  );
}
