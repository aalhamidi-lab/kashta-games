import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, newPhone, openGame, press, questionOn } from "./game.ts";
import { brokenWords, roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "أنا بعد!";

const say = async (page: Page, isMe: boolean) =>
  page
    .getByRole("main")
    .getByRole("button", { name: isMe ? SEGMENT : "مو أنا" })
    .click();
const handsOn = (page: Page) => page.getByRole("main").getByRole("status");

test("a hand goes up everywhere at once", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة", "جدتي"]);
  const [other = host, grandma = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, SEGMENT);
  await press(host, /ابدأ/);

  await expect(host.getByRole("main").getByRole("button", { name: "مو أنا" })).toBeVisible();
  expect(bank.habits.map(({ text }) => text)).toContain(await questionOn(host));
  await say(other, true);
  await Promise.all([
    expect(handsOn(host)).toHaveText("تنطبق عليك؟"),
    expect(handsOn(other)).toHaveText("منيرة!"),
    expect(handsOn(screen)).toHaveText("منيرة!"),
  ]);
  await say(grandma, true);
  await Promise.all([
    expect(handsOn(other)).toHaveText("منيرة وجدتي!"),
    expect(handsOn(screen)).toHaveText("منيرة وجدتي!"),
  ]);
  await say(host, false);
  await expect(handsOn(host)).toHaveText("منيرة وجدتي!");
  await expect(host.getByRole("navigation").getByRole("button", { name: "التالي" })).toBeEnabled();
});

const raise = async (page: Page, name: string) => page.getByRole("main").getByRole("button", { name }).click();

const playOn = async (page: Page, [up, ...rest]: string[][]): Promise<void> => {
  if (up === undefined) return;
  const [one = "", other = ""] = up;
  await page.clock.runFor(1000);
  await raise(page, one);
  await raise(page, other);
  await page.clock.runFor(1000);
  await press(page, "التالي");
  await playOn(page, rest);
};

test("one phone plays it with raised hands, to the two most alike", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "نورة", "بدر"]);
  await page.clock.install();
  await choose(page, SEGMENT);
  await press(page, /ابدأ/);
  await expect(page.getByText("١ من ٨")).toBeVisible();
  const alike = ["خالد", "بدر"];
  await playOn(page, [alike, alike, ["خالد", "نورة"], alike, alike, alike, alike, alike]);
  await expect(page.getByRole("main").getByRole("heading", { name: "خالد وبدر" })).toBeVisible();
  await expect(page.getByText("«أنا بعد!» سوا ٧ مرات")).toBeVisible();
  const shared = page.getByRole("main").getByRole("listitem");
  await expect(shared).toHaveCount(2);
  expect(await roomAboveBar(page, shared.last())).toBeGreaterThan(0);
});

for (const [width, height] of [
  [320, 568],
  [568, 320],
  [667, 331],
] as const) {
  test(`the sentence and both buttons have room on a screen of ${width} by ${height}`, async ({ browser }) => {
    const { host } = await openGame(browser, ["سعد", "جدتي", "جدي"]);
    await host.setViewportSize({ width, height });
    await choose(host, SEGMENT);
    await press(host, /ابدأ/);
    const notMe = host.getByRole("main").getByRole("button", { name: "مو أنا" });
    await expect(notMe).toBeEnabled();
    expect(await roomAboveBar(host, notMe)).toBeGreaterThan(0);
    expect(await brokenWords(host.getByRole("main"))).toEqual([]);
    const box = await notMe.boundingBox();
    expect(box?.height, "its words stay on one line").toBeLessThan(80);
  });
}
