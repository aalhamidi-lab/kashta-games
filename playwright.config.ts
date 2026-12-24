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
  projects: [
    { name: "android", use: devices["Pixel 7"] },
    // why: this one is for the Mac at GitHub, which draws many times slower than a phone: less motion and more time.
    {
      name: "iphone",
      timeout: 150_000,
      expect: { timeout: 30_000 },
      use: { ...devices["iPhone 15"], actionTimeout: 30_000, contextOptions: { reducedMotion: "reduce" } },
    },
  ],
  use: {
    baseURL: ADDRESS,
    locale: "ar-SA",
    actionTimeout: 10_000,
    // why: the offline worker answers instead of the network, and only its own test should depend on it.
    serviceWorkers: "block",
    screenshot: process.env.CI === undefined ? "off" : "on",
  },
});
