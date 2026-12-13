import { defineConfig } from "vitest/config";

// Headless logic tests: no browser, no GPU, no pointer capture.
// The physics / parkour / collision modules are DOM-free and three-free.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 20000,
  },
});
