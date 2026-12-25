/** @file Account page: permanent account deletion. */
import { useState } from 'react';
import { api } from './api.js';

/**
 * @param {object} props
 * @param {() => void} props.onDeleted Called after the account is gone
 */
export default function Account({ onDeleted }) {
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    setError('');
    try {
      await api('/auth/me', { password }, 'DELETE');
      onDeleted();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h2>Delete account</h2>
      <p>This permanently removes your account and predictions. It can't be undone.</p>
      <form onSubmit={submit}>
        <label>
          Password
          <input name="password" type="password" required autoComplete="current-password" />
        </label>
        <label>
          <span><input type="checkbox" required /> I understand</span>
        </label>
        {error && <p role="alert">{error}</p>}
        <button>Delete my account</button>
      </form>
    </section>
  );
}
