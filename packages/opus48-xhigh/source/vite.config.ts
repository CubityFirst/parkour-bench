import { defineConfig } from 'vite';

// Use a relative base so the built game can be hosted from any sub-path.
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
    sourcemap: false,
  },
});
