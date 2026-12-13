import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the production build works from any sub-path / static host.
  base: './',
  server: {
    host: true,
    open: false,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
});
