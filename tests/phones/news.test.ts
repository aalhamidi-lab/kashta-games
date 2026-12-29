import { expect, type Browser, type Locator, type Page } from "@playwright/test";

import { RELEASES, titleOf, VERSION } from "#web/copy/releases.ts";

import { newPhone, openGame } from "./game.ts";
import { test } from "./phone-test.ts";

const strip = (page: Page) => page.getByRole("button", { name: /وش الجديد؟/ }).filter({ hasNotText: VERSION });
const sheet = (page: Page) => page.getByRole("dialog", { name: "وش الجديد؟" });

const placeOf = (button: Locator) => button.evaluate(({ offsetTop }: HTMLElement) => offsetTop);

const returnTo = async (page: Page) => {
  await page.evaluate(() => {
    localStorage.setItem("milh:my-name", '"سعد"');
    localStorage.removeItem("milh:seen-news");
  });
  await page.reload();
};

const returning = async (browser: Browser) => {
  const phone = await newPhone(browser);
  await returnTo(phone);
  return phone;
};

test("whoever played before learns what is new, and only once", async ({ browser }) => {
  const phone = await returning(browser);
  await phone.setViewportSize({ width: 320, height: 568 });
  const before = await placeOf(strip(phone));
  await strip(phone).click();
  await expect(sheet(phone).getByRole("heading", { level: 3 })).toHaveText(RELEASES.map(({ no }) => `الإصدار ${no}`));
  await expect(sheet(phone).getByRole("strong")).toHaveText(RELEASES.flatMap(({ news }) => news.map(titleOf)));
  await sheet(phone).getByRole("button", { name: "إغلاق" }).click();
  await expect(sheet(phone)).toBeHidden();
  expect(await placeOf(strip(phone))).toEqual(before);
  await phone.reload();
  await expect(phone.getByRole("button", { name: "ابدأ لعبة جديدة" })).toBeVisible();
  await expect(strip(phone)).toHaveCount(0);
  await phone.getByRole("button", { name: VERSION }).click();
  await expect(sheet(phone)).toBeVisible();
});

test("a newcomer is not told about changes, and whoever waits for the game is", async ({ browser }) => {
  const newcomer = await newPhone(browser);
  await expect(newcomer.getByRole("button", { name: VERSION })).toBeVisible();
  await expect(strip(newcomer)).toHaveCount(0);

  const { players } = await openGame(browser, ["سعد", "نورة"]);
  const [player] = players;
  if (player === undefined) throw new Error("nobody came in");
  await expect(strip(player)).toHaveCount(0);
  await returnTo(player);
  await strip(player).click();
  await expect(sheet(player)).toBeVisible();
});
