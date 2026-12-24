import { expect, type Page } from "@playwright/test";

import { choose, openGame, optionsOf, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

// what: an iPhone keeps a strip at the bottom for itself, larger when it stands than when it lies on its side.
// why: the page is kept low, because the card reaches the bottom only when the question fills the rest.
const UPRIGHT = { width: 390, height: 664, strip: 34 };
const SIDEWAYS = { width: 844, height: 340, strip: 21 };

test.skip(({ browserName }) => browserName !== "chromium", "no other browser can pretend to have the strip");

const hold = async (page: Page, { strip, ...size }: typeof UPRIGHT) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: strip } });
  await page.setViewportSize(size);
};

const lastLineOn = (page: Page) => page.getByRole("status").getByRole("paragraph").last();

const roomAboveStrip = async (page: Page, { height, strip }: typeof UPRIGHT) => {
  const line = await lastLineOn(page).boundingBox();
  if (line === null) throw new Error("nothing to measure");
  return height - strip - line.y - line.height;
};

for (const held of [UPRIGHT, SIDEWAYS]) {
  const way = held === UPRIGHT ? "upright" : "sideways";
  test(`the source of an answer shows whole above the bar and the strip of an iPhone held ${way}`, async ({
    browser,
  }) => {
    const { host, players } = await openGame(browser, ["سعد", "نورة"]);
    const [noura] = players;
    if (noura === undefined) throw new Error("the player did not arrive");
    await Promise.all([hold(host, held), hold(noura, held)]);
    await choose(host, "المسابقة");
    await press(host, /ابدأ/);
    await expect(optionsOf(host)).toHaveCount(4);
    await press(host, "اكشف الجواب");
    await expect.poll(async () => roomAboveBar(host, lastLineOn(host))).toBeGreaterThanOrEqual(8);
    await expect.poll(async () => roomAboveStrip(noura, held)).toBeGreaterThanOrEqual(8);
  });
}
