import { expect, type Page } from "@playwright/test";

import { DEFAULT_SETTINGS } from "#game/index.ts";

import { bank, choose, optionsOf, press } from "./game.ts";
import { ownSite as test } from "./own-site.ts";

// why: every other test forbids the worker, so that none of them ever plays on files of an earlier build.
test.use({ serviceWorkers: "allow" });

const READY = "جاهزة بدون نت";
const OWN_QUESTION = "سؤال أضافه المدير؟";

const waitReady = async (page: Page, address: string) => {
  await page.goto(address);
  await expect(page.getByText(READY)).toBeVisible({ timeout: 30_000 });
};

const playOne = async (page: Page, address: string) => {
  await page.goto(address);
  await expect(page.getByText(READY)).toBeVisible();
  await page.getByRole("link", { name: /نلعب من جوال واحد/ }).click();
  await expect(page.getByText(READY)).toBeVisible();
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page).first()).toBeVisible();
};

test("one phone says when it has everything, and then plays without a network", async ({ own, page }) => {
  await waitReady(page, own.address);
  own.goAway();
  await playOne(page, own.address);
});

test("the questions that the owner added come along without a network", async ({ own, page }) => {
  const questions = [{ ...bank.questions[0], text: OWN_QUESTION }];
  own.site.changed.set("/api/bank", () => JSON.stringify({ bank: { ...bank, questions }, settings: DEFAULT_SETTINGS }));
  await waitReady(page, own.address);
  own.goAway();
  await playOne(page, own.address);
  await expect(page.getByText(OWN_QUESTION).first()).toBeVisible();
});

test("a download that gets nowhere says so, and goes on by itself once the network is better", async ({
  own,
  page,
}) => {
  own.site.missing = "/assets/bundled-";
  await page.goto(own.address);
  await expect(page.getByText(/نجهّزها للعب بدون نت/)).toBeVisible();
  await expect(page.getByText(READY)).toHaveCount(0);
  await expect(page.getByText("النت بطيء، خلّ الصفحة مفتوحة")).toBeVisible({ timeout: 30_000 });
  own.site.missing = "";
  await expect(page.getByText(READY)).toBeVisible({ timeout: 30_000 });
});

test("a phone that threw a file away fetches it again on the next visit", async ({ own, page }) => {
  await waitReady(page, own.address);
  await page.evaluate(async () => {
    const shelf = await caches.open("milh");
    const big = (await shelf.keys()).find(({ url }) => url.includes("/assets/bundled-"));
    if (big !== undefined) await shelf.delete(big);
  });
  await waitReady(page, own.address);
});
