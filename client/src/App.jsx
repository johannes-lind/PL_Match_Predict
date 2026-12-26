/**
 * @file Root component.
 */
import { useEffect, useState } from 'react';
import Account from './Account.jsx';
import { api } from './api.js';
import ChangePassword from './ChangePassword.jsx';
import AuthForm from './AuthForm.jsx';
import Leagues from './Leagues.jsx';
import Matches from './Matches.jsx';
import NavBar from './NavBar.jsx';
import Results from './Results.jsx';
import Rules from './Rules.jsx';
import Season from './Season.jsx';

/**
 * Shows the login form or the logged-in view.
 */
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Restore an existing session on page load. A 401 just means "not logged in".
  // The page is kept in the URL hash, so refresh and the back button work.
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const page = ['#predictions', '#season', '#rules', '#account'].includes(hash) ? hash.slice(1) : 'league';

  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch((err) => {
        if (err.status !== 401) setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    try {
      await api('/auth/logout', undefined, 'POST');
      setUser(null);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      {user && <NavBar page={page} username={user.username} onLogout={logout} />}
      <main>
        {!user && <h1>PL Match Predict</h1>}
        {error && <p role="alert">{error}</p>}
        {loading ? (
          <p>Loading…</p>
        ) : user ? (
          <>
            {page === 'league' && <Leagues />}
            {page === 'predictions' && <><Matches /><Results /></>}
            {page === 'season' && <Season />}
            {page === 'rules' && <Rules />}
            {page === 'account' && (
              <>
                <ChangePassword />
                <Account onDeleted={() => { window.location.hash = ''; setUser(null); }} />
              </>
            )}
          </>
        ) : (
          <AuthForm onLogin={(u) => { setError(''); setUser(u); }} />
        )}
      </main>
    </>
  );
}
