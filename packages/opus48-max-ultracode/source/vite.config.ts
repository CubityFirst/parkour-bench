import { defineConfig } from 'vite';

// Relative base so the build can be served from any sub-path (e.g. a games hub).
// A dedicated dev port avoids clashing with other local Vite instances.
export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5319,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    chunkSizeWarningLimit: 1500,
  },
});
