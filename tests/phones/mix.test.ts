import { expect } from "@playwright/test";

import { addPeople, choose, dock, openGame, press } from "./game.ts";
import { test } from "./phone-test.ts";

test("the host mixes an evening, changes it, and goes through it with one button", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await host.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  const sheet = host.getByRole("dialog", { name: "خلطة اللمّة" });
  // why: a second tap in the same place and at once is taken for a slip of the finger.
  await host.waitForTimeout(700);
  await sheet.getByRole("button", { name: "نص ساعة" }).click();
  await expect(sheet.getByRole("button", { name: "نص ساعة" })).toHaveAttribute("aria-pressed", "true");
  await sheet.getByRole("button", { name: "حماس" }).click();
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  const rows = sheet.getByRole("list", { name: "ترتيب الفقرات" }).getByRole("listitem");
  await expect(rows.last()).toContainText("التتويج");
  const count = await rows.count();
  expect(count).toBeGreaterThan(3);

  const name = (row: number) => rows.nth(row).locator("strong").innerText();
  const [first, second] = [await name(0), await name(1)];
  await sheet.getByRole("button", { name: `قدّم «${second}»` }).click();
  expect([await name(0), await name(1)]).toEqual([second, first]);
  await expect(rows.nth(1)).toContainText(/تعارف|مسابقات|ألعاب|سوالف/);
  await sheet.getByRole("button", { name: `وش هي «${first}»؟` }).click();
  const about = host.getByRole("dialog", { name: first });
  await expect(about.getByRole("heading", { name: "طريقتها" })).toBeVisible();
  const look = about.getByRole("img", { name: `صورة من داخل «${first}»` });
  await expect
    .poll(async () => look.evaluate(image => image instanceof HTMLImageElement && image.naturalWidth))
    .toBe(390);
  await about.getByRole("button", { name: "إغلاق" }).click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: `بدّل «${first}»` }).click();
  await expect(rows.nth(1)).not.toContainText(first);
  await sheet.getByRole("button", { name: `شيل «${second}»` }).click();
  await expect(rows).toHaveCount(count - 1);
  const start = await name(0);
  const next = await name(1);
  await sheet.getByRole("button", { name: "اعتمد الخلطة" }).click();

  await expect(noura.getByRole("list", { name: "فقرات لمّتكم" }).getByRole("listitem")).toHaveCount(count - 1);
  await host.waitForTimeout(500);
  await press(host, `الجاي: ${start}`);
  await expect(noura.getByRole("heading", { level: 1, name: start })).toBeVisible();
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeVisible();
  await choose(host, "استراحة");
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeVisible();
  await host.waitForTimeout(500);
  await press(host, `تخطّ «${next}»`);
  await expect(dock(host).getByRole("button", { name: `الجاي: ${next}` })).toBeHidden();
  await expect(dock(host).getByRole("button", { name: /^الجاي:/ })).toBeVisible();

  await press(host, "الفقرات");
  const list = host.getByRole("dialog", { name: "اختر الفقرة" });
  await list.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  await sheet.getByRole("button", { name: "خلطة ثانية" }).click();
  await expect(sheet.getByRole("button", { name: "نص ساعة" })).toHaveAttribute("aria-pressed", "true");
  await expect(sheet.getByRole("button", { name: "حماس" })).toHaveAttribute("aria-pressed", "true");
});

test("two who want to laugh are told that the rest of their hour is something else", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة"]);
  await page.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  const sheet = page.getByRole("dialog", { name: "خلطة اللمّة" });
  await sheet.getByRole("button", { name: "ضحك" }).click();
  await expect(sheet.getByText("مقالب ورسم وتخمين بين الربع")).toBeVisible();
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  await expect(sheet.getByText("فقرات الضحك ما غطّت وقتكم، فكمّلنا لكم من الحماس")).toBeVisible();

  // why: the same words over segments that all make them laugh would be about something they cannot see.
  const filler = sheet.getByRole("button", {
    name: /^شيل «(المسابقة|أسرع إجابة|لا تملّحها!|من الرابح الأكبر؟|وين الدولة؟|افقع البالون|القنبلة|تذكّر|وين الكلمة؟)»$/,
  });
  const fillers = await filler.count();
  expect(fillers).toBeGreaterThan(0);
  await Array.from({ length: fillers }).reduce<Promise<void>>(async (before, _, gone) => {
    await before;
    // why: a second tap on the same place right after the first is taken for a slip.
    await page.waitForTimeout(700);
    await filler.last().click();
    await expect(filler).toHaveCount(fillers - gone - 1);
  }, Promise.resolve());
  await expect(sheet.getByText("فقرات الضحك ما غطّت وقتكم، فكمّلنا لكم من الحماس")).toBeHidden();

  // why: this hour takes everything lively that two can play, and a button that does nothing looks broken.
  await sheet.getByRole("button", { name: "خلطة ثانية" }).click();
  await sheet.getByRole("button", { name: "حماس" }).click();
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  const swap = sheet.getByRole("button", { name: /^بدّل/ }).nth(1);
  await expect(swap).toBeDisabled();
  await sheet.getByRole("button", { name: /^شيل/ }).nth(2).click();
  await expect(swap).toBeEnabled();
});

test("two people are given only what two can play, and add another from the list of its group", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة"]);
  await page.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  const sheet = page.getByRole("dialog", { name: "خلطة اللمّة" });
  await expect(sheet.getByRole("group", { name: "كم شخص" }).getByRole("status")).toHaveText("٢");
  await expect(sheet.getByRole("button", { name: "نقّص" })).toBeDisabled();
  await expect(sheet.getByRole("group", { name: "كم وقتكم؟" }).getByRole("button")).toHaveText([
    "ربع ساعة",
    "نص ساعة",
    "ساعة",
  ]);
  await sheet.getByRole("button", { name: "روقان" }).click();
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  const rows = sheet.getByRole("list", { name: "ترتيب الفقرات" });
  await expect(rows).not.toContainText(/برا السالفة|مشّها عليهم|قول بس لا تقول/);
  await expect(sheet.getByRole("button", { name: "قدّم «التتويج»" })).toBeDisabled();

  const list = sheet.getByRole("combobox", { name: "أضف فقرة" });
  await expect(list.locator("optgroup[label='مسابقات'] option")).not.toHaveCount(0);
  await expect(list.locator("optgroup[label='ألعاب'] option")).not.toHaveCount(0);
  await expect(list.locator("optgroup[label='سوالف'] option", { hasText: "ضحّكنا!" })).toHaveCount(1);
  await list.selectOption({ label: "ضحّكنا!" });
  await expect(rows).toContainText("ضحّكنا!");
  await expect(list.locator("option", { hasText: "ضحّكنا!" })).toHaveCount(0);
});

test("a mix opens from its start on a phone held sideways, and tells a host who is still alone how it goes with everyone", async ({
  browser,
}) => {
  const { host } = await openGame(browser, ["سعد"]);
  await host.setViewportSize({ width: 568, height: 320 });
  await host.getByRole("button", { name: /^خلطة اللمّة/ }).click();
  const sheet = host.getByRole("dialog", { name: "خلطة اللمّة" });
  await sheet.getByRole("button", { name: "اخلطها" }).click();
  await expect(sheet.getByText("اضغط أي فقرة تعرف طريقتها وتشوف شكلها")).toBeInViewport();
  const free = sheet.getByRole("combobox", { name: "أضف فقرة" });
  const poll = "وش تسوي لو؟";
  if ((await free.getByRole("option", { name: poll }).count()) > 0) await free.selectOption({ label: poll });
  await sheet.getByRole("button", { name: `وش هي «${poll}»؟` }).click();
  const about = host.getByRole("dialog", { name: poll });
  await expect(about.getByText(/كل واحد/).first()).toBeVisible();
  await expect(about.getByText(/لحالك/)).toHaveCount(0);
  await about.getByRole("button", { name: "إغلاق" }).click();
  await sheet.getByRole("button", { name: "خلطة ثانية" }).click();
  await expect(sheet.getByText("كم وقتكم؟")).toBeInViewport();
});
