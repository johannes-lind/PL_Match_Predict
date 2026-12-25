/** @file Inserts test data directly into the database. */
import { pool } from '../../src/db.js';

/** Runs a query and returns its rows. */
export const sql = async (text, values) => (await pool.query(text, values)).rows;

export async function createUser(name) {
  const [user] = await sql(
    `INSERT INTO users (username, email, password_hash) VALUES ($1, $1 || '@test.com', 'unused')
     RETURNING id`, [name]);
  return user.id;
}

/** Adds a match kicking off the given number of hours from now (negative = past). */
export async function createMatch({ matchweek = 1, hours = 24, status = 'scheduled' } = {}) {
  const [match] = await sql(
    `INSERT INTO matches (matchweek, home_team, away_team, kickoff_at, status)
     VALUES ($1, 'Home', 'Away', now() + make_interval(hours => $2), $3) RETURNING id`,
    [matchweek, hours, status]);
  return match.id;
}

export async function predict(userId, matchId, [home, away, yellow, red]) {
  await sql(
    `INSERT INTO predictions (user_id, match_id, home_goals, away_goals, yellow_cards, red_cards)
     VALUES ($1, $2, $3, $4, $5, $6)`, [userId, matchId, home, away, yellow, red]);
}
