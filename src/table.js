/** @file Builds the league table from match results. */

/**
 * @param {Array<{homeTeam: string, awayTeam: string, status: string,
 *   homeGoals: ?number, awayGoals: ?number}>} matches All matches of the season
 * @returns Teams ordered by points, goal difference, goals scored and name.
 *   Only finished matches count. Official points deductions are not included.
 */
export function buildTable(matches) {
  const teams = new Map();
  const row = (team) => {
    if (!teams.has(team)) {
      teams.set(team, { team, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    }
    return teams.get(team);
  };

  /** Adds one finished match to one team's row. */
  const add = (t, scored, conceded) => {
    t.played += 1;
    t.goalsFor += scored;
    t.goalsAgainst += conceded;
    if (scored > conceded) { t.won += 1; t.points += 3; }
    else if (scored === conceded) { t.drawn += 1; t.points += 1; }
    else t.lost += 1;
  };

  for (const match of matches) {
    const home = row(match.homeTeam);
    const away = row(match.awayTeam);
    if (match.status !== 'finished') continue;
    add(home, match.homeGoals, match.awayGoals);
    add(away, match.awayGoals, match.homeGoals);
  }

  const difference = (t) => t.goalsFor - t.goalsAgainst;
  return [...teams.values()].sort((a, b) =>
    b.points - a.points || difference(b) - difference(a)
    || b.goalsFor - a.goalsFor || a.team.localeCompare(b.team));
}
