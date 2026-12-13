import { defineConfig } from 'vite';

// Minimal Vite config. Three.js is bundled; no extra plugins required.
export default defineConfig({
  base: './',
  server: {
    host: true,
    open: true,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
