import { defineConfig } from 'vitest/config';

// `base: './'` keeps the production build relocatable (it can be served from any sub-path).
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 60000,
  },
});
