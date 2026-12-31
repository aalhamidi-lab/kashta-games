import { expect, type Locator, type Page } from "@playwright/test";

import { openGame, OWNERS_TOPIC, press, pressAndConfirm } from "./game.ts";
import { test } from "./phone-test.ts";
import { OWNER_PIN } from "./start.ts";

const signIn = async (page: Page) => {
  await page.getByLabel("الرمز السري").fill(OWNER_PIN);
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("آخر أسبوعين")).toBeVisible();
};

const tapTwice = async (page: Page, button: Locator) => {
  await button.click({ trial: true });
  const place = await button.boundingBox();
  if (place === null) throw new Error("nothing to tap");
  const { x, y, width, height } = place;
  await page.mouse.click(x + width / 2, y + height / 2);
  await page.waitForTimeout(250);
  await page.mouse.click(x + width / 2, y + height / 2);
};

test("the owner signs in, adds a topic, and signs out", async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("الرمز السري").fill("wrong");
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("الرمز غلط")).toBeVisible();
  await signIn(page);
  // why: what was said about the wrong one must not lie over the page that the right one opened.
  await expect(page.getByText("الرمز غلط")).toBeHidden({ timeout: 500 });

  await page.getByRole("button", { name: "المحتوى" }).click();
  await page.getByRole("button", { name: /المواضيع/ }).click();
  await page.getByRole("button", { name: /ضيف/ }).click();
  await page.getByRole("dialog").getByRole("textbox").fill(OWNERS_TOPIC);
  // why: on some phones the two buttons share a place, and a press within half a second counts as a double tap.
  await page.waitForTimeout(500);
  await page.getByRole("dialog").getByRole("button", { name: /^ضيف/ }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("searchbox", { name: "ابحث" }).fill(OWNERS_TOPIC);
  await expect(page.getByText("العدد: ١")).toBeVisible();

  await page.getByRole("button", { name: "ضيف موضوع", exact: true }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("كلام ".repeat(90));
  await page.waitForTimeout(500);
  await page.getByRole("dialog").getByRole("button", { name: /^ضيف/ }).click();
  await expect(page.getByText("وأكثرها ٤٠٠ حرف")).toBeVisible();
  await page.getByRole("button", { name: "إغلاق" }).click();

  await page.getByRole("button", { name: "اطلع" }).click();
  await expect(page.getByLabel("الرمز السري")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("الرمز السري")).toBeVisible();
});

test("the owner asks for a country of their own, and cannot forget which one it is", async ({ page }) => {
  await page.goto("/admin");
  await signIn(page);
  await page.getByRole("button", { name: "المحتوى" }).click();
  await page.getByRole("button", { name: /أسئلة الدول/ }).click();
  await page.getByRole("button", { name: "ضيف سؤال عن دولة" }).click();
  const form = page.getByRole("dialog");
  await form.getByRole("textbox").fill("وين الدولة اللي كتبها الاختبار؟");
  await form.getByRole("button", { name: "ضيف", exact: true }).click();
  await expect(page.getByText("خانة «الدولة اللي هي الجواب» فاضية")).toBeVisible();
  await form.getByRole("combobox").selectOption({ label: "المغرب" });
  // why: all the tests share one site, and a round asks for its hard ones last, where no other test looks.
  await form.getByRole("button", { name: "صعب" }).click();
  await form.getByRole("button", { name: "ضيف", exact: true }).click();
  await expect(form).toBeHidden();
  await page.getByRole("searchbox", { name: "ابحث" }).fill("كتبها الاختبار");
  await expect(page.getByRole("listitem").filter({ hasText: "كتبها الاختبار" })).toContainText("صعب، المغرب");
});

test("an open menu follows the owner's page: a segment that is taken out leaves it, and comes back to it", async ({
  browser,
  page,
}) => {
  const name = "قصة وعبرة";
  const { host } = await openGame(browser, ["سعد"]);
  const menu = host.getByRole("dialog").getByRole("button");
  const expectOnMenu = (count: number) => expect(menu.filter({ hasText: name })).toHaveCount(count);
  await press(host, "الفقرات");
  await expect(menu.filter({ hasText: "المسابقة" })).toBeVisible();
  await page.goto("/admin");
  await signIn(page);
  await page.getByRole("button", { name: "الفقرات", exact: true }).click();
  const rowIn = (group: string) =>
    page.getByRole("region", { name: group }).getByRole("listitem").filter({ hasText: name });
  const removed = rowIn("فقرات محذوفة");
  const inGame = rowIn("سوالف");
  await expectOnMenu(1);
  await pressAndConfirm(inGame.getByRole("button", { name: "احذفها" }));
  await expect(removed).toBeVisible();
  await expectOnMenu(0);

  // why: the next row comes under the finger when this one leaves, and a second tap must not bring that back too.
  const others = page.getByRole("region", { name: "فقرات محذوفة" }).getByRole("listitem");
  const count = await others.count();
  await tapTwice(page, removed.getByRole("button", { name: "رجّعها" }));
  await expect(inGame).toBeVisible();
  await expect(removed).toHaveCount(0);
  await expect(others).toHaveCount(count - 1);
  await expectOnMenu(1);
});
