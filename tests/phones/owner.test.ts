import { expect, test } from "@playwright/test";

import { OWNER_PIN } from "./start.ts";

test("the owner signs in, adds a topic, and signs out", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("الرمز السري").fill("wrong");
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("الرمز غلط")).toBeVisible();
  await page.getByLabel("الرمز السري").fill(OWNER_PIN);
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("آخر أسبوعين")).toBeVisible();

  await page.getByRole("button", { name: "المحتوى" }).click();
  await page.getByRole("button", { name: /المواضيع/ }).click();
  await page.getByRole("button", { name: /ضيف/ }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("موضوع من الاختبار");
  await page.getByRole("dialog").getByRole("button", { name: /^ضيف/ }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("searchbox", { name: "ابحث" }).fill("موضوع من الاختبار");
  await expect(page.getByText("العدد: ١")).toBeVisible();

  await page.getByRole("button", { name: "اطلع" }).click();
  await expect(page.getByLabel("الرمز السري")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("الرمز السري")).toBeVisible();
});
