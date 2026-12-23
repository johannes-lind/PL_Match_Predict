/**
 * @file Health check routes, mounted at /api/health.
 */
import { Router } from 'express';
import { pool } from '../db.js';

export const healthRouter = Router();

/**
 * GET /api/health. 200 if the server is running.
 */
healthRouter.get('/', (req, res) => {
  res.json({ status: 'ok' });
});

/**
 * GET /api/health/db. 200 if the database answers, otherwise 503.
 */
healthRouter.get('/db', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (err) {
    console.error('Database check failed:', err.message);
    res.status(503).json({ status: 'unavailable' });
  }
});
