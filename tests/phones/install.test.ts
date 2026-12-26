import { expect, type Page } from "@playwright/test";

import { newPhone } from "./game.ts";
import { test } from "./phone-test.ts";

const strip = (page: Page) => page.getByRole("button", { name: /ضيفها لجوالك/ });

test("the home page explains how to keep the game among the apps", async ({ browser }) => {
  const phone = await newPhone(browser);
  await phone.setViewportSize({ width: 320, height: 568 });
  await strip(phone).click();
  const sheet = phone.getByRole("dialog", { name: "ضيفها لجوالك" });
  await expect(sheet.getByRole("listitem").filter({ hasText: "إضافة إلى الشاشة الرئيسية" })).toBeVisible();
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await expect(sheet).toBeHidden();
});

test("a phone that can install by itself is asked at once, and the steps come if it cannot any more", async ({
  browser,
}) => {
  const phone = await newPhone(browser);
  await phone.evaluate(() => {
    const prompt = async () => {
      document.title = "asked";
      return { outcome: "dismissed" };
    };
    window.dispatchEvent(Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt }));
  });
  await strip(phone).click();
  await expect(phone).toHaveTitle("asked");
  await expect(phone.getByRole("dialog")).toHaveCount(0);
  await strip(phone).click();
  await expect(phone.getByRole("dialog", { name: "ضيفها لجوالك" })).toBeVisible();
});

test("the game that was opened from the home screen offers nothing to add", async ({ browser }) => {
  const phone = await newPhone(browser);
  await phone.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await phone.reload();
  await expect(phone.getByRole("button", { name: "ابدأ لعبة جديدة" })).toBeVisible();
  await expect(strip(phone)).toHaveCount(0);
});
