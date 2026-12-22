import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the built game also works from a sub-folder.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
});
