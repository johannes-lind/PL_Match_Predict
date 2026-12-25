/** @file Settings for tests that use a real PostgreSQL database (npm run test:integration). */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/integration/**/*.test.js'],
    globalSetup: './test/integration/migrate.js',
    setupFiles: './test/integration/setup.js',
    // The files share one database, so they must not run at the same time.
    fileParallelism: false,
    testTimeout: 20000,
  },
});
