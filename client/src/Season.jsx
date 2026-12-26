/** @file Season statistics page. */
import { useEffect, useState } from 'react';
import { api } from './api.js';

/** A titled table of players with one statistic. */
function Players({ title, unit, players }) {
  return (
    <>
      <h2>{title}</h2>
      {players.length === 0 ? <p>No data yet.</p> : (
        <table>
          <thead><tr><th>Player</th><th>Team</th><th>{unit}</th></tr></thead>
          <tbody>
            {players.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.team}</td><td>{p.total}</td></tr>)}
          </tbody>
        </table>
      )}
    </>
  );
}

/** League table, last gameweek's results, top players and season totals. */
export default function Season() {
  const [season, setSeason] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/season').then(setSeason).catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>Premier League 2026-2027</h1>
      {error && <p role="alert">{error}</p>}
      {season && (
        <>
          <p>
            {season.totals.played} matches played · {season.totals.goals} goals ·{' '}
            {season.totals.yellowCards} yellow cards · {season.totals.redCards} red cards
          </p>

          {season.lastGameweek && (
            <>
              <h2>Gameweek {season.lastGameweek.matchweek} results</h2>
              <ul className="scores">
                {season.lastGameweek.matches.map((m) => (
                  <li key={m.id}>
                    <span>{m.homeTeam}</span>
                    <strong>{m.homeGoals}–{m.awayGoals}</strong>
                    <span>{m.awayTeam}</span>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2>League table</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th>
                  <th>GF</th><th>GA</th><th>GD</th><th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {season.table.map((t, i) => (
                  <tr key={t.team}>
                    <td>{i + 1}</td><td>{t.team}</td><td>{t.played}</td><td>{t.won}</td>
                    <td>{t.drawn}</td><td>{t.lost}</td><td>{t.goalsFor}</td><td>{t.goalsAgainst}</td>
                    <td>{t.goalsFor - t.goalsAgainst}</td><td><strong>{t.points}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Players title="Top scorers" unit="Goals" players={season.topScorers} />
          <Players title="Most assists" unit="Assists" players={season.topAssists} />
        </>
      )}
    </section>
  );
}
