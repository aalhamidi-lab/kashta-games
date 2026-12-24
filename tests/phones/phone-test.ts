import { test as base } from "@playwright/test";

// why: a phone that stays open after its test keeps drawing, and a slow Mac ends up with twenty of them behind the next.
export const test = base.extend<{ closing: undefined }>({
  closing: [
    async ({ browser }, use) => {
      await use(undefined);
      await Promise.all(browser.contexts().map(async context => context.close()));
    },
    { auto: true },
  ],
});
