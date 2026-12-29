import { expect } from "@playwright/test";

import { addPeople, choose, dock, openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

test("the host mixes an evening, changes it, and goes through it with one button", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await host.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  const sheet = host.getByRole("dialog", { name: "خلطة اللمّة" });
  await sheet.getByRole("button", { name: "متحمسين" }).click();
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  const rows = sheet.getByRole("list", { name: "ترتيب الفقرات" }).getByRole("listitem");
  await expect(rows.last()).toContainText("التتويج");
  const count = await rows.count();
  expect(count).toBeGreaterThan(3);

  const name = (row: number) => rows.nth(row).locator("strong").innerText();
  const [first, second] = [await name(0), await name(1)];
  await sheet.getByRole("button", { name: `قدّم «${second}»` }).click();
  expect([await name(0), await name(1)]).toEqual([second, first]);
  await sheet.getByRole("button", { name: `بدّل «${first}»` }).click();
  await expect(rows.nth(1)).not.toContainText(first);
  await sheet.getByRole("button", { name: `شيل «${second}»` }).click();
  await expect(rows).toHaveCount(count - 1);
  const start = await name(0);
  const next = await name(1);
  await sheet.getByRole("button", { name: "اعتمد الخلطة" }).click();

  await expect(noura.getByRole("list", { name: "فقرات لمّتكم" }).getByRole("listitem")).toHaveCount(count - 1);
  await press(host, `الجاي: ${start}`);
  await expect(noura.getByRole("heading", { level: 1, name: start })).toBeVisible();
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeVisible();
  await choose(host, "استراحة");
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeVisible();
  await host.waitForTimeout(500);
  await press(host, `تخطّ «${next}»`);
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeHidden();
  await expect(dock(host).getByRole("button", { name: /^الجاي:/ })).toBeVisible();
});

test("two people are given only what two can play, and are told when it is short", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة"]);
  await page.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  const sheet = page.getByRole("dialog", { name: "خلطة اللمّة" });
  await expect(sheet.getByRole("group", { name: "كم شخص" }).getByRole("status")).toHaveText("٢");
  await expect(sheet.getByRole("button", { name: "نقّص" })).toBeDisabled();
  await sheet.getByRole("button", { name: "ساعتين" }).click();
  await sheet.getByRole("button", { name: "رايقين" }).click();
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  await expect(sheet.getByText("هذا كل اللي يناسب مزاجكم وعددكم")).toBeVisible();
  const rows = sheet.getByRole("list", { name: "ترتيب الفقرات" });
  await expect(rows).not.toContainText(/برا السالفة|مشّها عليهم|قول بس لا تقول/);
  await expect(sheet.getByRole("button", { name: "قدّم «التتويج»" })).toBeDisabled();
});
