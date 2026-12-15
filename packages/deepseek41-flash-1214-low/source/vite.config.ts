import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Three.js is intentionally bundled in one chunk; this keeps builds quiet
    // while still flagging genuinely unexpected bundle growth.
    chunkSizeWarningLimit: 800,
  },
});
