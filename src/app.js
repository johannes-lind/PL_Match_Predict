import express from 'express';
import { healthRouter } from './routes/health.js';

export const app = express();

app.use(express.json());
app.use('/api/health', healthRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status ?? 500;
  res.status(status).json({ error: status < 500 ? err.message : 'Internal server error' });
});
