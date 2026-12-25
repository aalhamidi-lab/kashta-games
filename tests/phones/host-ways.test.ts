import { expect, type Page } from "@playwright/test";

import { openGame } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

test("the waiting page tells the host about people without a phone and about the television", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  const forGuests = host.getByRole("button", { name: "لاعب بدون جوال" });
  const forScreen = host.getByRole("button", { name: "على التلفزيون" });

  // why: what the host has to scroll for is what the host never finds.
  await host.setViewportSize({ width: 390, height: 664 });
  expect(await roomAboveBar(host, forGuests)).toBeGreaterThan(0);
  await host.setViewportSize({ width: 375, height: 553 });
  expect(await roomAboveBar(host, forScreen)).toBeGreaterThan(0);

  const sheet = host.getByRole("dialog");
  await forGuests.click();
  await sheet.getByRole("textbox", { name: "اسم لاعب بدون جوال" }).fill("جدتي");
  await sheet.getByRole("button", { name: "ضيفه" }).click();
  await expect(sheet.getByRole("listitem").filter({ hasText: "جدتي" })).toBeVisible();
  await sheet.getByRole("button", { name: "إغلاق" }).click();

  await forScreen.click();
  await expect(sheet.getByRole("button", { name: "أرسل رابط الشاشة" })).toBeVisible();

  await expect(noura.getByRole("button", { name: "أرسل الرابط للربع" })).toBeVisible();
  await expect(noura.getByRole("button", { name: "على التلفزيون" })).toBeHidden();
});

// why: a hurried finger comes down again after the sheet is there, and long before anyone has read it.
const tapTwice = async (page: Page, x: number, y: number) => {
  await page.mouse.click(x, y);
  await page.waitForTimeout(150);
  await page.mouse.click(x, y);
};

test("two quick taps on the same place open the sheet and press nothing in it", async ({ browser }) => {
  const { host } = await openGame(browser, ["بدر", "سلطان"]);
  await host.setViewportSize({ width: 390, height: 664 });
  const sheet = host.getByRole("dialog");
  const box = await host.getByRole("button", { name: "لاعب بدون جوال" }).boundingBox();
  if (box === null) throw new Error("the button is not there");
  const y = box.y + box.height / 2;

  // why: the middle of the button used to land on «طلّعه» in the host's own row, and its right side on «+١٠».
  await tapTwice(host, box.x + box.width / 2, y);
  await expect(sheet.getByRole("button", { name: "ضيفه" })).toBeVisible();
  // why: the question goes away by itself after a while, so waiting for it to be gone would prove nothing.
  await host.waitForTimeout(200);
  expect(await sheet.getByText(/أكيد؟ يطلع/).count()).toBe(0);
  await sheet.getByRole("button", { name: "إغلاق" }).click();

  await host.waitForTimeout(600);
  await tapTwice(host, box.x + box.width - 24, y);
  await host.waitForTimeout(400);
  await expect(sheet.getByRole("button", { name: "تراجع عن آخر نقاط" })).toBeDisabled();
});
