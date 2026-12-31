import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      { test: { name: "rules", include: ["src/**/*.test.ts"], css: true } },
      {
        test: {
          name: "live",
          include: ["tests/live/**/*.test.ts"],
          globalSetup: "tests/live/server.ts",
          testTimeout: 20_000,
        },
      },
    ],
  },
});
