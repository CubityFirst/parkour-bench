import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs so the production build also works from a sub-folder.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
