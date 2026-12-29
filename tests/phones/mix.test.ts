import { expect } from "@playwright/test";

import { choose, dock, openGame, press } from "./game.ts";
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
  await choose(host, "استراحة");
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeVisible();
});
