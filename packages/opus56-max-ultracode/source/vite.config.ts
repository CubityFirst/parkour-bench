import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so a production build can be hosted from any folder.
  base: './',
  build: {
    target: 'es2022',
    // three.js alone is larger than Vite's default 500 kB hint.
    chunkSizeWarningLimit: 1200,
  },
});
