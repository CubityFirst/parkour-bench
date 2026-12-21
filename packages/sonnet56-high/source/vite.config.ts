import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build can be hosted from any sub-folder.
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
