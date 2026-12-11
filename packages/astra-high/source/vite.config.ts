import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        // Cache the renderer independently of course and controller edits.
        manualChunks: { three: ['three'] },
      },
    },
  },
})
