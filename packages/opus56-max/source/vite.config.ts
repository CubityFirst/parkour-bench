import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so a build works from any folder on any static host.
  base: './',
  build: {
    target: 'es2022',
    // Three.js is one large module; splitting it would only add a request.
    chunkSizeWarningLimit: 900,
  },
});
