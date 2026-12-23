/**
 * @file Vite configuration for the React client.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Same origin for the browser, so the session cookie works without CORS.
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
