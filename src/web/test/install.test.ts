import { expect, it } from "vitest";

import { deviceOf } from "#web/install/install-steps.ts";

it("knows an iPhone, an iPad that calls itself a Mac, and an Android phone", () => {
  const device = (userAgent: string, maxTouchPoints = 0) => deviceOf({ userAgent, maxTouchPoints });
  expect(device("Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)", 5)).toBe("iphone");
  expect(device("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe("iphone");
  expect(device("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe("computer");
  expect(device("Mozilla/5.0 (Linux; Android 15; Pixel 9)", 5)).toBe("android");
});
