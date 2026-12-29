import { expect, type Page } from "@playwright/test";

import { newPhone } from "./game.ts";
import { test } from "./phone-test.ts";

const heard = (page: Page) => page.evaluate(() => Number(document.documentElement.dataset.effects ?? 0));

test("every press makes one sound, a sheet makes its own, and a silenced phone makes none", async ({ browser }) => {
  const phone = await newPhone(browser);
  await phone.addInitScript({ path: "tests/note-nasheed.js" });
  await phone.goto("/solo");
  await phone.getByRole("button", { name: "الفقرات" }).click();
  await phone.getByRole("button", { name: "إغلاق" }).click();
  await phone.waitForTimeout(600);

  const before = await heard(phone);
  const sheet = phone.getByRole("dialog");
  await phone.getByRole("button", { name: "الفقرات" }).click();
  await expect(sheet).toBeVisible();
  await expect.poll(async () => heard(phone)).toBe(before + 1);
  await phone.waitForTimeout(600);
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await expect.poll(async () => heard(phone)).toBe(before + 2);

  await phone.getByRole("button", { name: "الأصوات" }).click();
  await phone.waitForTimeout(600);
  await phone.getByRole("button", { name: "الفقرات" }).click();
  await expect(sheet).toBeVisible();
  await phone.waitForTimeout(300);
  expect(await heard(phone)).toBe(before + 2);
});
