import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  test: {
    environment: "node",

    include: ["tests/integration/**/*.test.ts"],

    clearMocks: true,
    restoreMocks: true,

    fileParallelism: false,

    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
