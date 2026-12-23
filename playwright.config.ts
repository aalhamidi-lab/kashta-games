import { defineConfig, devices } from "@playwright/test";

import { ADDRESS } from "./tests/phones/start.ts";

export default defineConfig({
  testDir: "tests/phones",
  globalSetup: "./tests/phones/start.ts",
  fullyParallel: true,
  forbidOnly: process.env.CI !== undefined,
  workers: 3,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    ...devices["Pixel 7"],
    baseURL: ADDRESS,
    locale: "ar-SA",
    actionTimeout: 10_000,
    // why: the offline worker answers instead of the network, and only its own test should depend on it.
    serviceWorkers: "block",
  },
});
