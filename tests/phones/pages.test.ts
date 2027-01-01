import { expect, type Page } from "@playwright/test";

import { DEFAULT_SETTINGS } from "#game/index.ts";
import { VERSION } from "#web/copy/releases.ts";

import { answersOn, choose, newPhone, openGame, optionsOf, press } from "./game.ts";
import { contrastsOf } from "./measure.ts";
import { test } from "./phone-test.ts";

const expectToFit = async (page: Page, where: string) => {
  // why: a phone zooms out of a page that is too wide, so the page is held against the phone and not against itself.
  const wide = await page.evaluate(() => Math.max(innerWidth, document.documentElement.scrollWidth));
  expect(wide, `${where} is wider than the phone`).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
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
    await (await answersOn(player)).right.click();
    await (await answersOn(host)).right.click();
    await expect(player.getByRole("status").getByText("+١٠")).toBeVisible();
    await expectToFit(player, "the answer");
    await press(host, "الإدارة");
    await expect(host.getByRole("dialog")).toBeVisible();
    await expectToFit(host, "the host's tools");
    expect(errors).toEqual([]);
  });
}

// why: one of these writes in white and the other in dark.
for (const segment of ["المسابقة", "وين الدولة"]) {
  test(`the words of every card in the menu can be read over «${segment}»`, async ({ page }) => {
    await page.goto("/solo");
    await choose(page, segment);
    await press(page, "الفقرات");
    const cards = page.getByRole("dialog").getByRole("listitem").getByRole("button");
    await expect(cards.first()).toBeVisible();
    const contrasts = await contrastsOf(cards);
    expect(contrasts.length).toBeGreaterThan(10);
    expect(contrasts.filter(({ contrast }) => contrast < 4.5)).toEqual([]);
  });
}

test("the start button does not move when the count of players arrives late", async ({ page }) => {
  const { title, tagline } = DEFAULT_SETTINGS;
  await page.route("**/api/visit", async route => {
    await page.waitForTimeout(700);
    await route.fulfill({ json: { online: 7, title, tagline, removed: [] } });
  });
  await page.goto("/");
  const start = page.getByRole("button", { name: "ابدأ لمّة جديدة" });
  await page.evaluate(() => document.fonts.ready);
  const before = await start.boundingBox();
  await expect(page.getByText("٧ يلعبون الحين")).toBeVisible();
  expect(await start.boundingBox()).toEqual(before);
});

test("a title writes its digits like the rest of the page, so that ٣ is not read as ٢", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const widths = await page.evaluate(async () => {
    const brush = document.createElement("canvas").getContext("2d");
    const measure = async (font: string, text: string) => {
      await document.fonts.load(`700 90px ${font}`, text);
      if (brush !== null) brush.font = `700 90px ${font}`;
      return brush?.measureText(text).width;
    };
    const title = getComputedStyle(document.documentElement).getPropertyValue("--display");
    const body = '"Baloo Bhaijaan 2"';
    const digits = Array.from("٠١٢٣٤٥٦٧٨٩");
    const inTitle = await Promise.all(digits.map(digit => measure(title, digit)));
    const inBody = await Promise.all(digits.map(digit => measure(body, digit)));
    return { inTitle, inBody, titleWord: await measure(title, "ملح"), bodyWord: await measure(body, "ملح") };
  });
  expect(widths.inTitle).toEqual(widths.inBody);
  expect(widths.titleWord).not.toBe(widths.bodyWord);
});

test("the way in explains what went wrong", async ({ page }) => {
  await page.goto("/?g=ABCDE");
  await expect(page.getByText("وين راحت؟")).toBeVisible();
  await page.goto("/?g=12");
  await expect(page.getByText("الرمز مو مضبوط")).toBeVisible();
  await page.goto("/");
  await page.getByRole("textbox", { name: /رمز/ }).fill("abcde");
  await page.getByRole("button", { name: "ادخل" }).click();
  await expect(page.getByText("وين راحت؟")).toBeVisible();
});

test("a page part that never arrives does not leave a blank page", async ({ page }) => {
  await page.route(/solo-page/, route => route.abort());
  await page.goto("/solo");
  await expect(page.getByText("علّقت الصفحة")).toBeVisible();
});

test("every page ends with the line that the owner wrote, and a question keeps its whole screen", async ({
  browser,
}) => {
  const written = "تطوير فلان ٢٠٢٧";
  const writeIt = async (page: Page) =>
    page.context().route("**/api/visit", async route => {
      const answer = await route.fetch();
      await route.fulfill({ response: answer, json: { ...(await answer.json()), credit: written } });
    });
  const visitor = await newPhone(browser);
  await writeIt(visitor);
  await visitor.goto("/");
  await expect(visitor.getByText(written)).toBeVisible();
  await expect(visitor.getByText(VERSION)).toBeVisible();
  await visitor.goto("/admin");
  await expect(visitor.getByText(written)).toBeVisible();
  await visitor.goto("/?g=12");
  await expect(visitor.getByText(written)).toBeVisible();

  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await writeIt(host);
  await host.reload();
  await expect(host.getByText(written)).toBeVisible();
  await choose(host, "المسابقة");
  await expect(host.getByText(written)).toBeVisible();
  await press(host, /ابدأ/);
  await expect(host.getByText(written)).toBeHidden();
});

test("without a line from the owner, no page has one", async ({ browser }) => {
  const visitor = await newPhone(browser);
  await visitor.goto("/");
  await expect(visitor.locator("footer")).toContainText(VERSION);
  await visitor.goto("/admin");
  await expect(visitor.getByLabel("الرمز السري")).toBeVisible();
  await expect(visitor.locator("footer")).toHaveCount(0);
});
