import { expect, type Page } from "@playwright/test";

import { arabicNumber } from "#web/copy/arabic.ts";

import { addPeople, bank, choose, newPhone, openGame, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const skyOn = (page: Page) => page.getByRole("group", { name: "البالونات" });
const pointsOn = (page: Page) => page.getByRole("paragraph").filter({ hasText: "نقاطك" });

const topicOn = async (page: Page) => {
  const asked = await page.locator("main h1").innerText();
  const found = bank.balloons.find(({ topic }) => topic === asked);
  if (found === undefined) throw new Error(`the bank has no balloons for «${asked}»`);
  return found;
};

// why: a balloon is in the air for a few seconds and a Mac at GitHub is slow, so the page itself taps on what comes by.
const popAsTheyCome = async (page: Page, words: string[], count: number) =>
  skyOn(page).evaluate(
    async (sky, { wanted, most }) =>
      new Promise<void>(done => {
        let left = most;
        const looking = setInterval(() => {
          const next = [...sky.querySelectorAll("button")].find(({ innerText }) => wanted.includes(innerText));
          next?.click();
          if (next !== undefined) left -= 1;
          if (left > 0) return;
          clearInterval(looking);
          done();
        }, 100);
      }),
    { wanted: words, most: count }
  );

test("a right balloon gives points and a wrong one takes them", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة"]);
  const [player = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, "فقّع البالون");
  await press(host, /ابدأ/);
  await expect(skyOn(player)).toBeVisible();
  const { topic, right, wrong } = await topicOn(player);
  await expect(screen.getByRole("heading", { name: topic })).toBeVisible();
  await popAsTheyCome(player, right, 2);
  await expect(pointsOn(player)).toContainText(arabicNumber(4));
  await expect(screen.getByRole("list", { name: "اللي يفقّعون" })).toContainText(arabicNumber(4));
  await popAsTheyCome(player, wrong, 1);
  await expect(pointsOn(player)).toContainText(arabicNumber(2));
});

test("the whole sky fits on a phone that is held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 331 });
  await page.clock.install();
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "فقّع البالون");
  await press(page, /ابدأ/);
  await page.clock.fastForward(8000);
  await expect(skyOn(page)).toBeInViewport({ ratio: 1 });
  // why: it cannot be scrolled, so there must be nothing to scroll to.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0);
  expect((await skyOn(page).boundingBox())?.height).toBeGreaterThan(110);
});

for (const [width, height] of [
  [320, 568],
  [667, 331],
] as const) {
  test(`the topic shows while the phone is passed on, on a screen of ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/solo");
    await addPeople(page, ["أبو عبدالرحمن بن عبدالعزيز", "أم عبداللطيف بنت عبدالرحمن"]);
    await choose(page, "فقّع البالون");
    // why: the clock stands still, so the balloons do not rise while a slow machine is still looking.
    await page.clock.setFixedTime(new Date());
    await press(page, /ابدأ/);
    await expect(page.getByText("مرّروا الجوال")).toBeVisible();
    // why: the topic lands from a larger size.
    await expect.poll(async () => roomAboveBar(page, page.getByRole("heading", { level: 1 }))).toBeGreaterThan(0);
  });
}

test("one phone goes around, and each one pops in turn", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "فقّع البالون");
  await press(page, /ابدأ/);
  const turn = page.getByText(/^الدور على/);
  const isKhalid = (await turn.innerText()).includes("خالد");
  await page.clock.fastForward(8000);
  await expect(skyOn(page)).toBeVisible();
  await popAsTheyCome(page, (await topicOn(page)).right, 1);
  await expect(pointsOn(page)).toContainText(arabicNumber(2));
  await page.clock.fastForward(40_000);
  await expect(page.getByRole("status").getByText(`الدور الجاي: ${isKhalid ? "منيرة" : "خالد"}`)).toBeVisible();
});
