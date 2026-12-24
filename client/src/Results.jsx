/** @file The user's past predictions compared with the actual results. */
import { useEffect, useState } from 'react';
import { api } from './api.js';

/** Formats a result or prediction, e.g. "2–1, 3 yellow, 0 red". */
const describe = (m) => `${m.homeGoals}–${m.awayGoals}, ${m.yellowCards} yellow, ${m.redCards} red`;

/** What happened in the match, depending on its status. */
function outcome(match) {
  if (match.status === 'finished') return `Result: ${describe(match.result)}`;
  if (match.status === 'postponed') return 'Postponed';
  return 'Awaiting final result';
}

/** Lists matches that have kicked off and that the user predicted. */
export default function Results() {
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/matches/results')
      .then((data) => setResults(data.results))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h2>My results</h2>
      {error && <p role="alert">{error}</p>}
      {results?.length === 0 && <p>No results yet.</p>}
      {results?.map((match) => (
        <details key={match.id}>
          <summary>
            <strong>{match.homeTeam} – {match.awayTeam}</strong>
            {match.status === 'finished' && match.points !== null && <span>Points: {match.points}</span>}
          </summary>
          <small>{new Date(match.kickoffAt).toLocaleString()}</small>
          <p>You: {describe(match.prediction)}</p>
          <p>{outcome(match)}</p>
        </details>
      ))}
    </section>
  );
}
