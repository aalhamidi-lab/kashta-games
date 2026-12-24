import { expect, test, type Page } from "@playwright/test";

import { openGame, press } from "./game.ts";
import { OWNER_PIN } from "./start.ts";

const signIn = async (page: Page) => {
  await page.getByLabel("الرمز السري").fill(OWNER_PIN);
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("آخر أسبوعين")).toBeVisible();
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

test("a removed segment comes back to the game from the owner's page, and leaves it again", async ({
  browser,
  page,
}) => {
  const name = "قصة وعبرة";
  const { host, link } = await openGame(browser, ["سعد"]);
  const menu = host.getByRole("dialog").getByRole("button");
  const comeBackToMenu = async (count: number) => {
    await host.goto(link);
    await press(host, "الفقرات");
    await menu.filter({ hasText: "المسابقة" }).waitFor();
    expect(await menu.filter({ hasText: name }).count()).toBe(count);
  };
  // why: a room looks for the owner's changes when someone comes in, and at most once in two seconds.
  const expectOnMenu = (count: number) => expect(() => comeBackToMenu(count)).toPass();
  await page.goto("/admin");
  await signIn(page);
  await page.getByRole("button", { name: "الفقرات", exact: true }).click();
  const rowIn = (group: string) =>
    page.getByRole("region", { name: group }).getByRole("listitem").filter({ hasText: name });
  const removed = rowIn("فقرات محذوفة");
  const inGame = rowIn("مشاركات");
  await expectOnMenu(0);

  await removed.getByRole("button", { name: "رجّعها" }).click();
  await expect(inGame).toBeVisible();
  await expect(removed).toHaveCount(0);
  await expectOnMenu(1);

  await inGame.getByRole("button", { name: "احذفها" }).click();
  await page.waitForTimeout(500);
  await inGame.getByRole("button", { name: "أكيد؟" }).click();
  await expect(removed).toBeVisible();
  await expectOnMenu(0);
});
