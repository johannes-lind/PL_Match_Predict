/** @file Point rules and scoring of finished matches. */

/** Points per correct part of a prediction. */
export const POINTS = { outcome: 3, exactScore: 2, yellowCards: 1, redCards: 1 };

/**
 * Scores one prediction against a result. Both have homeGoals, awayGoals, yellowCards, redCards.
 * The exact score bonus comes on top of the outcome points.
 * @returns {number}
 */
export function scorePrediction(prediction, result) {
  const outcome = (m) => Math.sign(m.homeGoals - m.awayGoals);
  let points = 0;
  if (outcome(prediction) === outcome(result)) points += POINTS.outcome;
  if (prediction.homeGoals === result.homeGoals && prediction.awayGoals === result.awayGoals) {
    points += POINTS.exactScore;
  }
  if (prediction.yellowCards === result.yellowCards) points += POINTS.yellowCards;
  if (prediction.redCards === result.redCards) points += POINTS.redCards;
  return points;
}

const columns = (t) => `json_build_object('homeGoals', ${t}.home_goals, 'awayGoals', ${t}.away_goals,
  'yellowCards', ${t}.yellow_cards, 'redCards', ${t}.red_cards)`;

/**
 * Stores points for all predictions on finished matches. Safe to repeat, and
 * updates the points if a result is corrected later.
 * @param {import("pg").Pool} pool
 */
export async function scorePredictions(pool) {
  const { rows } = await pool.query(
    `SELECT p.id, p.points, ${columns('p')} AS prediction, ${columns('m')} AS result
     FROM predictions p JOIN matches m ON m.id = p.match_id
     WHERE m.status = 'finished'`,
  );
  for (const row of rows) {
    const points = scorePrediction(row.prediction, row.result);
    if (points !== row.points) {
      await pool.query('UPDATE predictions SET points = $1 WHERE id = $2', [points, row.id]);
    }
  }
}
