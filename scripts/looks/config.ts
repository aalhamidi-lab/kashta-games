import { defineConfig } from "@playwright/test";

import { ADDRESS } from "../../tests/phones/start.ts";

export default defineConfig({
  testDir: ".",
  testMatch: "*.shoot.ts",
  globalSetup: "../../tests/phones/start.ts",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  use: {
    baseURL: ADDRESS,
    locale: "ar-SA",
    viewport: { width: 390, height: 664 },
    hasTouch: true,
    isMobile: true,
    contextOptions: { reducedMotion: "reduce" },
    serviceWorkers: "block",
  },
});
