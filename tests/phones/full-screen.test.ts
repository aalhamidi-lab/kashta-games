import { expect } from "@playwright/test";

import { choose, openGame } from "./game.ts";
import { test } from "./phone-test.ts";

test("a wide page fills the screen from its corner, and a phone's page has no such icon", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await page.goto("/");
  const canFill = await page.evaluate(() => document.fullscreenEnabled);
  const grow = page.getByRole("button", { name: "املأ الشاشة" });
  await expect(grow).toHaveCount(canFill ? 1 : 0);
  if (canFill) {
    await grow.click();
    await page.getByRole("button", { name: "صغّر الشاشة" }).click();
    await expect(grow).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 664 });
  await expect(grow).toBeHidden();
});

test("the television's icon lies beside the title of the names, and goes once the screen is full", async ({
  browser,
}) => {
  const { host, link } = await openGame(browser, ["سعد", "نورة"]);
  const tv = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await tv.goto(link.replace("/?", "/tv?"));
  await choose(host, "المسابقة");
  const title = tv.getByRole("heading", { name: "اللاعبين" });
  await expect(title).toBeVisible();
  test.skip(!(await tv.evaluate(() => document.fullscreenEnabled)), "this browser cannot fill a screen");
  const icon = tv.getByRole("button", { name: "املأ الشاشة" });
  await icon.click();
  await expect(tv.getByRole("button", { name: "صغّر الشاشة" })).toHaveCSS("opacity", "0", { timeout: 12_000 });
});
