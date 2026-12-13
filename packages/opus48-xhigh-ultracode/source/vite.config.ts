import { defineConfig } from 'vite';

// Minimal Vite config. Three.js is the only runtime dependency; it is large, so we
// bump the chunk-size warning limit to avoid noisy build output.
export default defineConfig({
  base: './',
  build: {
    target: 'es2021',
    chunkSizeWarningLimit: 1500,
  },
  server: {
    host: '127.0.0.1',
  },
});
