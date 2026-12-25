/** @file Account deletion. */

/**
 * Deletes a user and their data in one transaction. Leagues they own pass to the
 * longest-standing other member; leagues with nobody else are deleted.
 * Sessions, memberships and predictions are removed by ON DELETE CASCADE.
 * @param {import("pg").Pool} pool
 * @param {number} userId
 */
export async function deleteAccount(pool, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE leagues l SET owner_id = (
         SELECT user_id FROM league_members WHERE league_id = l.id AND user_id <> $1
         ORDER BY joined_at, user_id LIMIT 1)
       WHERE owner_id = $1
         AND EXISTS (SELECT 1 FROM league_members WHERE league_id = l.id AND user_id <> $1)`,
      [userId],
    );
    await client.query('DELETE FROM leagues WHERE owner_id = $1', [userId]);
    await client.query('DELETE FROM users WHERE id = $1', [userId]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
