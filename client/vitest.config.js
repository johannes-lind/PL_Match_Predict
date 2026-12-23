/** @file Frontend test settings: React with a simulated browser (jsdom). */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', restoreMocks: true, setupFiles: './test/setup.js' },
});
