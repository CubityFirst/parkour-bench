import { defineConfig } from 'vite';

// Relative base so the production build can be hosted from any sub-path.
export default defineConfig({
  base: './',
  // Lets several dev servers run side by side without sharing a dep cache.
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
});
