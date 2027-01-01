import { expect, test, type BrowserContext, type Page } from "@playwright/test";

import { bank, choose, optionsOf, press } from "./game.ts";

// why: every other test forbids the worker, so that none of them ever plays on files of an earlier build.
test.use({ serviceWorkers: "allow" });

const READY = "جاهزة بدون نت";
const OWN_QUESTION = "سؤال أضافه المدير؟";

const goOffline = async (context: BrowserContext) => {
  await context.setOffline(true);
};

const playOne = async (page: Page) => {
  await page.goto("/");
  await expect(page.getByText(READY)).toBeVisible();
  await page.getByRole("link", { name: /نلعب من جوال واحد/ }).click();
  await expect(page.getByText(READY)).toBeVisible();
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page).first()).toBeVisible();
};

test("one phone says when it has everything, and then plays without a network", async ({ context, page }) => {
  await page.goto("/");
  await expect(page.getByText(READY)).toBeVisible({ timeout: 15_000 });
  await goOffline(context);
  await playOne(page);
});

test("the questions that the owner added come along without a network", async ({ context, page }) => {
  const [first] = bank.questions;
  if (first === undefined) throw new Error("the bank has no question");
  await context.route("**/api/bank", async route => {
    const answer = await route.fetch();
    const kept: unknown = await answer.json();
    if (typeof kept !== "object" || kept === null || !("bank" in kept)) throw new Error("no bank came");
    const questions = [{ ...first, text: OWN_QUESTION }];
    await route.fulfill({ json: { ...kept, bank: { ...Object(kept.bank), questions } } });
  });
  await page.goto("/");
  await expect(page.getByText(READY)).toBeVisible({ timeout: 15_000 });
  await goOffline(context);
  await context.unroute("**/api/bank");
  await playOne(page);
  await expect(page.getByText(OWN_QUESTION).first()).toBeVisible();
});

test("a download that stops says so, and goes on once the network is back", async ({ browserName, context, page }) => {
  test.skip(browserName !== "chromium", "only Chromium lets a test stop what a worker downloads");
  await context.route("**/assets/bundled-*", async route => route.abort());
  await page.goto("/");
  await expect(page.getByText(/نجهّزها للعب بدون نت/)).toBeVisible();
  await expect(page.getByText(READY)).toHaveCount(0);
  await expect(page.getByText("ما كمل التحميل، افتح النت شوي")).toBeVisible({ timeout: 14_000 });
  await context.unroute("**/assets/bundled-*");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByText(READY)).toBeVisible({ timeout: 15_000 });
});

test("a phone that threw a file away fetches it again on the next visit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(READY)).toBeVisible({ timeout: 15_000 });
  await page.evaluate(async () => {
    const shelf = await caches.open("milh");
    const big = (await shelf.keys()).find(({ url }) => url.includes("/assets/bundled-"));
    if (big !== undefined) await shelf.delete(big);
  });
  await page.reload();
  await expect(page.getByText(READY)).toBeVisible({ timeout: 15_000 });
});
