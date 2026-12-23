/**
 * @file Entry point: starts the HTTP server on PORT (default 3000).
 */
import { app } from './app.js';

const port = process.env.PORT || 3000;

app.listen(port, (err) => {
  if (err) throw err;
  console.log(`API listening on http://localhost:${port}`);
});
