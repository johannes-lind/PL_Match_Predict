/**
 * @file Shared PostgreSQL connection pool, configured by DATABASE_URL.
 */
import pg from 'pg';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 3000,
});

// An idle client losing its connection must not crash the server.
pool.on('error', (err) => console.error('Database pool error:', err.message));
