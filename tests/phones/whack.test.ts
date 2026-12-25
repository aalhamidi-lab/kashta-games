import { expect, type Page } from "@playwright/test";

import { arabicNumber } from "#web/copy/arabic.ts";

import { addPeople, choose, newPhone, openGame, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const POTS = 9;
const LONG_NAMES = ["أبو عبدالرحمن بن عبدالعزيز", "أم عبداللطيف بنت عبدالرحمن", "نورة"];

const fieldOn = (page: Page) => page.getByRole("group", { name: "القدور" });
const potsOn = (page: Page) => fieldOn(page).getByRole("button");
const pointsOn = (page: Page) => page.getByRole("paragraph").filter({ hasText: "نقاطك" });

interface Aim {
  me: string;
  isRight: boolean;
  count: number;
}

// why: a face is up for a moment and a Mac at GitHub is slow, so the page itself hits whoever comes up.
const hitAsTheyCome = async (page: Page, aim: Aim) =>
  fieldOn(page).evaluate(
    async (field, { me, isRight, count }) =>
      new Promise<void>(done => {
        let left = count;
        const looking = setInterval(() => {
          const sign = document.querySelector("main h1")?.textContent;
          const wanted = sign === "نفسك!" ? me : sign;
          const up = [...field.querySelectorAll("button")].filter(pot => !pot.ariaLabel?.includes("فاضي"));
          const next = up.find(pot => (pot.ariaLabel === wanted) === isRight);
          next?.click();
          if (next !== undefined) left -= 1;
          if (left > 0) return;
          clearInterval(looking);
          done();
        }, 100);
      }),
    aim
  );

test("whoever is on the sign gives points, and anybody else takes them", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة"]);
  const [player = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, "اجلد ربعك");
  await press(host, /ابدأ/);
  await expect(potsOn(player)).toHaveCount(POTS);
  await expect(screen.getByRole("heading", { name: /^اجلد: / })).toBeVisible();
  await hitAsTheyCome(player, { me: "منيرة", isRight: true, count: 2 });
  await expect(pointsOn(player)).toContainText(arabicNumber(4));
  await expect(screen.getByRole("list", { name: "اللي يلعبون" })).toContainText(arabicNumber(4));
  await hitAsTheyCome(player, { me: "منيرة", isRight: false, count: 1 });
  await expect(pointsOn(player)).toContainText(arabicNumber(2));
});

for (const [width, height, least] of [
  [320, 568, 80],
  [375, 553, 80],
  [568, 320, 64],
  [667, 331, 70],
] as const) {
  test(`every pot shows on a screen of ${width} by ${height}, whatever the names`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.clock.install();
    await page.goto("/solo");
    await addPeople(page, LONG_NAMES);
    await choose(page, "اجلد ربعك");
    await press(page, /ابدأ/);
    await page.clock.fastForward(8000);
    await expect(potsOn(page)).toHaveCount(POTS);
    const rooms = await Promise.all((await potsOn(page).all()).map(async pot => roomAboveBar(page, pot)));
    expect(Math.min(...rooms)).toBeGreaterThanOrEqual(0);
    // why: it cannot be scrolled, so there must be nothing to scroll to.
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
    expect((await potsOn(page).first().boundingBox())?.height).toBeGreaterThan(least);
  });
}

test("one phone goes around, and the end tells who was hit the most", async ({ page }) => {
  await page.clock.install();
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "اجلد ربعك");
  await press(page, /ابدأ/);
  const turn = page.getByText(/^الدور على/);
  const isKhalid = (await turn.innerText()).includes("خالد");
  await page.clock.fastForward(8000);
  await expect(potsOn(page)).toHaveCount(POTS);
  const wanted = await page.locator("main h1").innerText();
  await hitAsTheyCome(page, { me: "", isRight: true, count: 1 });
  await expect(pointsOn(page)).toContainText(arabicNumber(2));
  await page.clock.fastForward(40_000);
  await expect(page.getByRole("listitem").filter({ hasText: wanted })).toContainText("جلدة وحدة");
  await expect(page.getByRole("status").getByText(`الدور الجاي: ${isKhalid ? "منيرة" : "خالد"}`)).toBeVisible();
});
