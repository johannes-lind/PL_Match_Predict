/**
 * @file Builds the Express app. Kept apart from server.js so tests can use it without opening a port.
 */
import express from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { authRouter } from './routes/auth.js';
import { healthRouter } from './routes/health.js';
import { leaguesRouter } from './routes/leagues.js';
import { matchesRouter } from './routes/matches.js';
import { seasonRouter } from './routes/season.js';

export const app = express();

app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/leagues', leaguesRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/season', seasonRouter);

// Serve the built frontend when it exists (as in Docker). In development Vite
// serves it instead. Pages use the URL hash, so no catch-all route is needed.
const clientDir = join(import.meta.dirname, '..', 'client', 'dist');
if (existsSync(clientDir)) app.use(express.static(clientDir));

// Reached only when no route above matched.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler. Details of server errors are logged, never sent to the client.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status ?? 500;
  res.status(status).json({ error: status < 500 ? err.message : 'Internal server error' });
});
