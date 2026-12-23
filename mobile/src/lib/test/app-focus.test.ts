import { expect, mock, test } from "bun:test";

import { focusManager } from "@tanstack/react-query";

let report: (status: string) => void = () => undefined;

await mock.module("react-native", () => ({
  AppState: {
    addEventListener: (_: string, listener: typeof report) => {
      report = listener;
      return { remove: () => undefined };
    },
  },
}));

const { followAppFocus } = await import("@/lib/app-focus");

test("the game stops asking only while the app is out of sight", () => {
  followAppFocus();

  const asksAfter = (status: string) => {
    report(status);
    return focusManager.isFocused();
  };

  expect(asksAfter("inactive")).toBe(true);
  expect(asksAfter("background")).toBe(false);
  expect(asksAfter("active")).toBe(true);
});
