import { defineConfig } from 'vite';

// Relative base so the production build can be hosted from any sub-folder.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
  server: {
    host: '127.0.0.1',
  },
});
