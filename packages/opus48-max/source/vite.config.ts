import { defineConfig } from 'vite';

// Relative base so the built game can be served from any sub-path
// (e.g. when embedded in a hub) as well as from the root.
export default defineConfig({
  base: './',
  server: {
    // Default dev port; Vite auto-picks the next free port if taken.
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2021',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
