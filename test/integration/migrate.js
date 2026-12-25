/** @file Runs once before all integration tests: brings the test schema up to date. */
import { execFileSync } from 'node:child_process';
import { testDatabaseUrl } from './env.js';

export default function setup() {
  execFileSync(process.execPath, ['src/migrate.js'], {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    stdio: 'inherit',
  });
}
