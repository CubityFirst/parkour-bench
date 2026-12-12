import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the built game can be hosted from any sub-path.
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
