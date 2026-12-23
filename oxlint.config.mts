import { react } from "@ashstack/lint/react";
import { defineConfig } from "oxlint";

const PURE =
  "The rules of the game run on the server and in the browser, so they get time and chance from their caller.";

export default defineConfig({
  extends: [react()],
  options: { typeAware: true, reportUnusedDisableDirectives: "error" },
  env: { node: true, browser: true },
  ignorePatterns: ["dist/**", ".wrangler/**", "**/*.d.ts"],
  rules: {
    "typescript/no-deprecated": "error",
    "typescript/no-floating-promises": "error",
    "typescript/only-throw-error": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/no-unsafe-member-access": "error",
    "typescript/no-unsafe-return": "error",
    "eslint/preserve-caught-error": "error",
    // why: the compiler checks the same with noImplicitReturns, and it knows when a switch covers every case.
    "typescript/consistent-return": "off",
  },
  overrides: [
    {
      files: ["src/game/**", "src/content/**", "src/protocol/**"],
      rules: {
        "no-restricted-globals": [
          "error",
          { name: "crypto", message: PURE },
          { name: "performance", message: PURE },
          { name: "setTimeout", message: PURE },
        ],
        "no-restricted-properties": [
          "error",
          { object: "Date", property: "now", message: PURE },
          { object: "Math", property: "random", message: PURE },
        ],
      },
    },
  ],
});
