import { expect } from "@playwright/test";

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
