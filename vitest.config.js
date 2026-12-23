/** @file Backend test settings. The client folder has its own. */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/**/*.test.js'], environment: 'node', restoreMocks: true },
});
