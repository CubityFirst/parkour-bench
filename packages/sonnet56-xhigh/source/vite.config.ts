import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the built game can be hosted from any sub-folder.
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
