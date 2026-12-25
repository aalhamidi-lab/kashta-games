import { expect, type Page } from "@playwright/test";

import { addGuests, bank, choose, openGame, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const cardOn = async (page: Page) => {
  const words = await page.getByRole("main").innerText();
  return bank.hellos.find(({ text }) => words.includes(text))?.text;
};

// why: two taps within 400 ms count as one, and here one press follows another right away.
const pressNext = async (page: Page, name: string) => {
  await page.waitForTimeout(500);
  await press(page, name);
};

test("everyone says who they are once, with one change of card, and the segment is over", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [other = host] = players;
  await choose(host, "حيّ من جانا");
  await press(host, "اسحب");
  // why: the guide on the host's phone names a card of its own as an example, until the turn takes its place.
  const called = /جاك الدور يا|الدور على/;
  await Promise.all([host, other].map(async page => expect(page.getByText(called)).toBeVisible()));
  const first = await cardOn(host);
  expect(first).toBeDefined();

  // why: the host has the button in the bar, and anyone else has it under their own card.
  const change = (await other.getByText("جاك الدور يا").isVisible()) ? other : host;
  await host.waitForTimeout(500);
  await change.getByRole("button", { name: "غيّر البطاقة" }).click();
  await expect(change.getByRole("button", { name: "غيّر البطاقة" })).toBeHidden();
  await expect.poll(async () => cardOn(host)).not.toBe(first);

  await pressNext(host, "ابدأ");
  await expect(host.getByRole("timer")).toBeVisible();
  await pressNext(host, "انتهى الكلام");
  await expect(host.getByText("حيّ الله")).toBeVisible();
  await pressNext(host, "اللي بعده");
  await pressNext(host, "ابدأ");
  await pressNext(host, "انتهى الكلام");
  await expect(host.getByText("الكل أخذ دوره")).toBeVisible();
  await expect(host.getByRole("navigation").getByRole("button", { name: "اختر فقرة" })).toBeVisible();
});

test("a lap whose last one stepped out ends with one press, and their turn waits for them", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد"]);
  await addGuests(host, ["جدتي"]);
  await choose(host, "حيّ من جانا");
  await press(host, "اسحب");
  await pressNext(host, "ابدأ");
  await pressNext(host, "انتهى الكلام");
  await pressNext(host, "اللي بعده");
  const bar = host.getByRole("navigation");
  await expect(bar.getByRole("button", { name: "غيّر المتكلم" })).toBeHidden();
  await pressNext(host, "خلّصنا");
  await expect(bar.getByRole("button", { name: "اسحب" })).toBeVisible();
  await pressNext(host, "اسحب");
  await expect(bar.getByRole("button", { name: "خلّصنا" })).toBeVisible();
});

for (const [width, height] of [
  [320, 568],
  [568, 320],
] as const) {
  test(`a card has room above the bar on a screen of ${width} by ${height}`, async ({ browser }) => {
    const { host } = await openGame(browser, ["سعد"]);
    await host.setViewportSize({ width, height });
    await choose(host, "حيّ من جانا");
    await press(host, "اسحب");
    const lead = host.getByText("قل اسمك، وجاوب بجملة");
    await expect(lead).toBeVisible();
    expect(await roomAboveBar(host, lead)).toBeGreaterThan(0);
  });
}
