/**
 * @file Imports Premier League fixtures and results from the Fantasy Premier League API.
 * The API needs no key, but it is unofficial and may change without notice.
 */
import { scorePredictions } from './scoring.js';

const BASE = 'https://fantasy.premierleague.com/api';

async function getJson(path) {
  const res = await fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`FPL API ${path} responded ${res.status}`);
  return res.json();
}

/** Total of one statistic (e.g. "yellow_cards") over both teams' players. */
function total(fixture, identifier) {
  const stat = fixture.stats.find((s) => s.identifier === identifier);
  return stat ? [...stat.h, ...stat.a].reduce((sum, p) => sum + p.value, 0) : 0;
}

/**
 * Converts an API fixture to our matches columns.
 * @param {object} fixture Item from /fixtures/
 * @param {Map<number, string>} teams Team names by API id
 */
export function toMatch(fixture, teams) {
  let status = 'scheduled';
  if (!fixture.event || !fixture.kickoff_time) status = 'postponed';
  else if (fixture.finished) status = 'finished';
  else if (fixture.started) status = 'live';
  const hasResult = status === 'finished' || status === 'live';

  return {
    externalId: `fpl-${fixture.code}`, // code is the fixture's stable identifier
    matchweek: fixture.event,
    homeTeam: teams.get(fixture.team_h),
    awayTeam: teams.get(fixture.team_a),
    kickoffAt: fixture.kickoff_time,
    status,
    homeGoals: hasResult ? fixture.team_h_score : null,
    awayGoals: hasResult ? fixture.team_a_score : null,
    yellowCards: hasResult ? total(fixture, 'yellow_cards') : null,
    redCards: hasResult ? total(fixture, 'red_cards') : null,
  };
}

/** Inserts or updates every player's season totals in one statement. */
async function savePlayers(pool, elements, teams) {
  if (!elements.length) return;
  const players = elements.map((p) => ({
    id: p.id, name: p.web_name, team: teams.get(p.team), goals: p.goals_scored, assists: p.assists,
  }));
  await pool.query(
    `INSERT INTO player_stats (id, name, team, goals, assists)
     SELECT * FROM jsonb_to_recordset($1::jsonb)
       AS p(id int, name text, team text, goals smallint, assists smallint)
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, team = EXCLUDED.team,
       goals = EXCLUDED.goals, assists = EXCLUDED.assists`,
    [JSON.stringify(players)],
  );
}

/**
 * Fetches the whole season and inserts or updates it.
 * @param {import("pg").Pool} pool
 * @returns {Promise<number>} Number of fixtures received
 */
export async function syncMatches(pool) {
  const [bootstrap, fixtures] = await Promise.all([getJson('/bootstrap-static/'), getJson('/fixtures/')]);
  const teams = new Map(bootstrap.teams.map((team) => [team.id, team.name]));

  for (const match of fixtures.map((f) => toMatch(f, teams))) {
    // Without a date we can't insert it, but an existing match must be closed.
    if (match.status === 'postponed') {
      await pool.query("UPDATE matches SET status = 'postponed' WHERE external_id = $1", [match.externalId]);
      continue;
    }
    await pool.query(
      `INSERT INTO matches (external_id, matchweek, home_team, away_team, kickoff_at, status,
         home_goals, away_goals, yellow_cards, red_cards)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (external_id) DO UPDATE SET
         matchweek = EXCLUDED.matchweek, kickoff_at = EXCLUDED.kickoff_at, status = EXCLUDED.status,
         home_goals = EXCLUDED.home_goals, away_goals = EXCLUDED.away_goals,
         yellow_cards = EXCLUDED.yellow_cards, red_cards = EXCLUDED.red_cards`,
      [match.externalId, match.matchweek, match.homeTeam, match.awayTeam, match.kickoffAt,
        match.status, match.homeGoals, match.awayGoals, match.yellowCards, match.redCards],
    );
  }
  await savePlayers(pool, bootstrap.elements ?? [], teams);
  await scorePredictions(pool);
  return fixtures.length;
}
