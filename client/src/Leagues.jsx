/** @file The logged-in user's leagues: list, create, join and view members. */
import { useEffect, useState } from 'react';
import { api } from './api.js';

/** Lists the user's leagues and holds the create and join forms. */
export default function Leagues() {
  const [leagues, setLeagues] = useState([]);
  const [selected, setSelected] = useState(null); // { id, members }
  const [error, setError] = useState('');

  /** Runs an API action and shows its error, if any. */
  async function run(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  const load = async () => setLeagues((await api('/leagues')).leagues);

  useEffect(() => {
    run(load);
  }, []);

  /** Returns a submit handler that posts the form, clears it and reloads. */
  const submitTo = (path) => (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    run(async () => {
      await api(path, Object.fromEntries(new FormData(form)));
      form.reset();
      await load();
    });
  };

  const showMembers = (id) =>
    run(async () => setSelected({ id, members: (await api(`/leagues/${id}/members`)).members }));

  return (
    <section>
      <h2>My leagues</h2>
      {error && <p role="alert">{error}</p>}
      <ul>
        {leagues.map((league) => (
          <li key={league.id}>
            <button className="link" onClick={() => showMembers(league.id)}>{league.name}</button>
            {' '}Invite code: <code>{league.inviteCode}</code>
            {selected?.id === league.id && (
              <ul>
                {selected.members.map((member) => <li key={member.id}>{member.username}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={submitTo('/leagues')}>
        <label>
          New league name
          <input name="name" required minLength={3} maxLength={50} />
        </label>
        <button>Create league</button>
      </form>
      <form onSubmit={submitTo('/leagues/join')}>
        <label>
          Invite code
          <input name="inviteCode" required />
        </label>
        <button>Join league</button>
      </form>
    </section>
  );
}
