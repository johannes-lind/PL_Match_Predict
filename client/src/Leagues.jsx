/** @file The logged-in user's leagues: list, create, join and point standings. */
import { useEffect, useState } from 'react';
import { api } from './api.js';

/**
 * Point standings of one league.
 * @param {object} props
 * @param {number} props.id League id
 */
function Standings({ id }) {
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/leagues/${id}/members`)
      .then((data) => setMembers(data.members))
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p role="alert">{error}</p>;
  return (
    <table>
      <thead>
        <tr><th>#</th><th>Player</th><th>Points</th></tr>
      </thead>
      <tbody>
        {members.map((member, index) => (
          <tr key={member.id}>
            <td>{index + 1}</td><td>{member.username}</td><td>{member.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Lists the user's leagues and holds the create and join forms. */
export default function Leagues() {
  const [leagues, setLeagues] = useState([]);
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

  return (
    <section>
      <h2>My leagues</h2>
      {error && <p role="alert">{error}</p>}
      {leagues.map((league) => (
        <article key={league.id}>
          <h3>{league.name}</h3>
          <p>Invite code: <code>{league.inviteCode}</code></p>
          <Standings id={league.id} />
        </article>
      ))}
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
