import { expect, type Page } from "@playwright/test";

import { aroundOne, choose, openGame, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

// why: these leave the least room for the words, standing up and held sideways.
const SMALL = [
  [320, 568],
  [375, 553],
  [568, 320],
] as const;

const lookAtAll = async (host: Page) => {
  const cards = host.getByRole("dialog").getByRole("listitem").getByRole("button");
  const sizes = SMALL.map(([width, height]) => ({ width, height }));
  const covered: string[] = [];
  const lookAt = async (place: number) => {
    await host.setViewportSize({ width: 390, height: 844 });
    await press(host, "الفقرات");
    const card = cards.nth(place);
    const name = (await card.innerText()).split("\n")[0] ?? "";
    await card.click();
    await expect(host.getByRole("dialog")).toBeHidden();
    // why: neither the closing nor the break has a page on how to play.
    if (["التتويج", "استراحة"].includes(name)) return;
    // why: the segment changes once the server has answered, and until then the page still shows the one before.
    await expect(host.getByRole("main").getByRole("heading", { name, exact: true })).toBeVisible();
    const guide = host.locator("main ol li, main p").last();
    await sizes.reduce(async (before, size) => {
      await before;
      await host.setViewportSize(size);
      const room = await roomAboveBar(host, guide);
      if (room < 0) covered.push(`${name} on ${size.width} by ${size.height}: ${room}`);
    }, Promise.resolve());
  };
  await press(host, "الفقرات");
  const count = await cards.count();
  await host.getByRole("button", { name: "إغلاق" }).click();
  await Array.from({ length: count }).reduce<Promise<void>>(
    (before, _, place) => before.then(() => lookAt(place)),
    Promise.resolve()
  );
  expect(count).toBeGreaterThan(20);
  expect(covered).toEqual([]);
};

test("how to play every segment shows whole above the host's bar on the smallest phones", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await lookAtAll(host);
});

test("how to play every segment around one phone shows whole as well", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  await aroundOne(host, ["جدتي", "نورة"]);
  await lookAtAll(host);
});

// why: the countdown is over in seconds, so nobody can scroll to points that stand under the edge.
test("the points stand whole on a player's phone held sideways, before the round and while it counts down", async ({
  browser,
}) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await noura.setViewportSize({ width: 568, height: 320 });
  await choose(host, "تخمين الكلمة");
  const points = noura.getByRole("list", { name: "توزيع النقاط" });
  await expect(points).toBeInViewport({ ratio: 1 });
  await expect(noura.getByText("اكتب الكلمة قبل غيرك")).toBeInViewport({ ratio: 1 });
  await press(host, /ابدأ/);
  await expect(noura.getByText("استعدوا")).toBeVisible();
  await expect(points).toBeInViewport({ ratio: 1 });
});
