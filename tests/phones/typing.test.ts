import { expect, type Locator, type Page } from "@playwright/test";

import { choose, openGame, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SMALL = { width: 360, height: 330 };
const LARGE = { width: 412, height: 460 };
const SIDEWAYS = { width: 640, height: 120 };
const SMALLEST = { width: 320, height: 300 };

// why: Android makes the page shorter when its keyboard comes, and an upright phone is then wider than it is high.
const writeOn = async (page: Page, box: Locator, size: typeof SMALL) => {
  await box.click();
  await page.setViewportSize(size);
  await expect(box).toBeInViewport({ ratio: 1 });
  // why: a box with no room for its text puts every new letter before the last one, so the letters come one by one here.
  await box.fill("");
  await box.pressSequentially("قهوة");
  await expect(box).toHaveValue("قهوة");
  await expect(box).toBeInViewport({ ratio: 1 });
};

const wordBoxOn = (page: Page) => page.getByRole("textbox", { name: "اكتب الكلمة" });

const widthOf = async (box: Locator) => box.evaluate(input => input.getBoundingClientRect().width);

test("a player writes a word below the hint and the letters", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura] = players;
  if (noura === undefined) throw new Error("the player did not arrive");
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  await writeOn(noura, wordBoxOn(noura), SMALL);
  expect(await widthOf(wordBoxOn(noura))).toBeGreaterThan(SMALL.width / 2);
  await expect(noura.getByRole("main").getByRole("heading", { level: 2 })).toBeInViewport({ ratio: 1 });
  await expect(noura.getByRole("img", { name: /^الكلمة/ })).toBeInViewport({ ratio: 1 });
});

test("a host writes a word above the bar, which makes way when the page gets too short for both", async ({
  browser,
}) => {
  const { host } = await openGame(browser, ["سعد"]);
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  const box = wordBoxOn(host);
  const reveal = host.getByRole("button", { name: "اكشف الجواب" });
  await writeOn(host, box, LARGE);
  await expect.poll(async () => roomAboveBar(host, box)).toBeGreaterThanOrEqual(0);
  await writeOn(host, box, SMALL);
  await expect(reveal).toBeHidden();
  await writeOn(host, box, SIDEWAYS);
  await host.setViewportSize(SMALL);
  await box.blur();
  await expect(reveal).toBeVisible();
});

test("whoever pulls the page away from the box and writes on sees the letters again", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  await choose(host, "تخمين الكلمة");
  await press(host, /ابدأ/);
  const box = wordBoxOn(host);
  await writeOn(host, box, LARGE);
  await host.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => roomAboveBar(host, box)).toBeLessThan(0);
  await host.keyboard.type("ة");
  await expect.poll(async () => roomAboveBar(host, box)).toBeGreaterThanOrEqual(0);
});

test("the button that lets a player in stays in sight above the keyboard", async ({ browser, page }) => {
  const { link } = await openGame(browser, ["سعد"]);
  await page.setViewportSize({ width: SMALL.width, height: 640 });
  await page.goto(link);
  await writeOn(page, page.getByRole("textbox", { name: "اسمك" }), SMALL);
  await expect(page.getByRole("button", { name: "ادخل اللعبة" })).toBeInViewport({ ratio: 1 });
});

test("whoever pulls the page past the box to a button is left there", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ابدأ لعبة جديدة" }).click();
  await writeOn(page, page.getByRole("textbox", { name: "اسمك" }), SIDEWAYS);
  const last = page.getByRole("button", { name: "أدير بس، ما ألعب" });
  await last.scrollIntoViewIfNeeded();
  // why: a browser hides its own bars while the page is pulled, and that makes the page taller.
  await page.setViewportSize({ ...SIDEWAYS, height: SIDEWAYS.height + 50 });
  await expect(page.getByRole("textbox", { name: "اسمك" })).not.toBeInViewport({ ratio: 1 });
  await expect(last).toBeInViewport({ ratio: 1 });
});

test("a host adds a name in a sheet that keeps its room over the keyboard", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  const tall = host.viewportSize() ?? LARGE;
  await host.getByRole("button", { name: "من جوال واحد" }).click();
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  const box = sheet.getByRole("textbox", { name: "اسم اللاعب" });
  await writeOn(host, box, SMALL);
  await writeOn(host, box, SIDEWAYS);
  await host.setViewportSize(tall);
  await box.fill("جدي");
  await sheet.getByRole("button", { name: "ضيفه" }).click();
  await expect(sheet.getByRole("listitem").filter({ hasText: "جدي" })).toBeVisible();
});

test("the button that saves the name of the game shows above the keyboard of the smallest phone", async ({
  browser,
}) => {
  const { host } = await openGame(browser, ["سعد"]);
  await host.setViewportSize({ width: SMALLEST.width, height: 568 });
  await press(host, "الإدارة");
  const sheet = host.getByRole("dialog");
  await sheet.getByRole("button", { name: "اللعبة", exact: true }).click();
  await writeOn(host, sheet.getByRole("textbox", { name: "عنوان اللعبة" }), SMALLEST);
  await expect(sheet.getByRole("button", { name: "احفظ" })).toBeInViewport({ ratio: 1 });
});
