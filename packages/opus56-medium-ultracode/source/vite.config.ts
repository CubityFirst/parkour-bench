import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so a build can be served from any sub-folder.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
