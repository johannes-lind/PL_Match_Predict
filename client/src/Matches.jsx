/** @file Upcoming matches with a prediction form for each. */
import { useEffect, useState } from 'react';
import { api } from './api.js';

const FIELDS = [
  ['homeGoals', 'Home goals'],
  ['awayGoals', 'Away goals'],
  ['yellowCards', 'Yellow cards'],
  ['redCards', 'Red cards'],
];

/**
 * One collapsible match with its prediction form. A saved prediction gets a check mark.
 * A locked match is shown but can't be edited.
 * @param {object} props
 * @param {object} props.match As returned by GET /api/matches
 */
function Match({ match }) {
  const [status, setStatus] = useState(match.prediction ? 'Saved' : '');

  async function save(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = Object.fromEntries(FIELDS.map(([name]) => [name, Number(data.get(name))]));
    setStatus('Saving…');
    try {
      await api(`/matches/${match.id}/prediction`, body, 'PUT');
      setStatus('Saved');
    } catch (err) {
      setStatus(err.message);
    }
  }

  return (
    <details>
      <summary>
        <strong>{match.homeTeam} – {match.awayTeam}</strong>
        <span role="status">
          {status === 'Saved'
            ? <span className="check" role="img" aria-label="Prediction saved">✓</span>
            : status}
        </span>
      </summary>
      <form onSubmit={save} onChange={() => setStatus('Not saved')}>
        <small>{new Date(match.kickoffAt).toLocaleString()}</small>
          <fieldset disabled={match.locked}>
        {FIELDS.map(([name, label]) => (
            <label key={name} className={name}>
              {label}
              <input name={name} type="number" min="0" max="99" required defaultValue={match.prediction?.[name] ?? 0} />
            </label>
          ))}
          <button>Save prediction</button>
        </fieldset>
      </form>
    </details>
  );
}

/** Loads and lists the upcoming matches. */
export default function Matches() {
  const [matches, setMatches] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/matches').then((data) => setMatches(data.matches)).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h2>{matches?.length ? `Gameweek ${matches[0].matchweek}` : 'Upcoming matches'}</h2>
      {error && <p role="alert">{error}</p>}
      {matches?.some((match) => match.locked) && <p>Predictions are closed: the gameweek has started.</p>}
      {matches?.length === 0 && <p>No upcoming matches.</p>}
      {matches?.map((match) => <Match key={match.id} match={match} />)}
    </section>
  );
}
