import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so the production build can be hosted from any sub-path.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
