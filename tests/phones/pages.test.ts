import { expect, test, type Page } from "@playwright/test";

import { DEFAULT_SETTINGS } from "#game/index.ts";

import { choose, openGame, optionsOf, press } from "./game.ts";

const expectToFit = async (page: Page, where: string) => {
  const { wide, has } = await page.evaluate(() => ({
    wide: document.documentElement.scrollWidth,
    has: document.documentElement.clientWidth,
  }));
  expect(wide, `${where} is wider than the phone`).toBeLessThanOrEqual(has);
};

const watchForErrors = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(String(error)));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
};

for (const [width, height] of [
  [320, 568],
  [390, 664],
  [820, 1180],
] as const) {
  test(`every screen fits ${width} by ${height}`, async ({ browser }) => {
    const { host, players } = await openGame(browser, ["سعد", "عبدالرحمن بن محمد"]);
    const [player = host] = players;
    await Promise.all([host, player].map(page => page.setViewportSize({ width, height })));
    const errors = watchForErrors(player);
    await expectToFit(host, "the lobby");
    await expectToFit(player, "the waiting page");
    await choose(host, "المسابقة");
    await expectToFit(host, "the introduction");
    await press(host, /ابدأ/);
    await expect(optionsOf(player).first()).toBeEnabled();
    await expectToFit(player, "a question");
    await press(host, "اكشف الجواب");
    await expect(player.getByText("فاتك السؤال")).toBeVisible();
    await expectToFit(player, "the answer");
    await press(host, "الإدارة");
    await expect(host.getByRole("dialog")).toBeVisible();
    await expectToFit(host, "the host's tools");
    expect(errors).toEqual([]);
  });
}

test("the start button does not move when the count of players arrives late", async ({ page }) => {
  const { title, tagline } = DEFAULT_SETTINGS;
  await page.route("**/api/visit", async route => {
    await page.waitForTimeout(700);
    await route.fulfill({ json: { online: 7, title, tagline, removed: [] } });
  });
  await page.goto("/");
  const start = page.getByRole("button", { name: "ابدأ لعبة جديدة" });
  await page.evaluate(() => document.fonts.ready);
  const before = await start.boundingBox();
  await expect(page.getByText("٧ يلعبون الحين")).toBeVisible();
  expect(await start.boundingBox()).toEqual(before);
});

test("the way in explains what went wrong", async ({ page }) => {
  await page.goto("/?g=ABCDE");
  await expect(page.getByText("وين راحت؟")).toBeVisible();
  await page.goto("/?g=12");
  await expect(page.getByText("الرمز ناقص")).toBeVisible();
  await page.goto("/");
  await page.getByRole("textbox", { name: /رمز/ }).fill("abcde");
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("وين راحت؟")).toBeVisible();
});

test("a page part that never arrives does not leave a blank page", async ({ page }) => {
  await page.route(/solo-page/, route => route.abort());
  await page.goto("/solo");
  await expect(page.getByText("تعلّقت الصفحة")).toBeVisible();
});
