import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so a production build can be hosted from any sub-path.
  base: './',
  build: {
    target: 'es2022',
    // Three.js alone is ~700 kB minified; that is expected for this project.
    chunkSizeWarningLimit: 1000,
  },
});
