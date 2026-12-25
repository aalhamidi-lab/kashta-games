import { expect, type Page } from "@playwright/test";

import { choose, newPhone, openGame, sitDown } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const characters = (page: Page) => page.getByRole("dialog").getByRole("group", { name: "الشخصيات" });
const mine = (page: Page) => characters(page).getByRole("button", { pressed: true });

// what: takes a character nobody else has, and gives back its name.
const takeAnother = async (page: Page) => {
  const free = characters(page).locator("button:enabled[aria-pressed=false]").first();
  const name = (await free.getAttribute("aria-label")) ?? "";
  await free.click();
  await expect(mine(page)).toHaveAccessibleName(name);
  return name;
};

test("a player who waits for the game is offered another character", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  // why: the host of a small phone still has to see the button that calls everybody.
  await host.setViewportSize({ width: 375, height: 667 });
  expect(await roomAboveBar(host, host.getByRole("button", { name: "أرسل الرابط للربع" }))).toBeGreaterThan(0);
  await noura.getByRole("button", { name: "غيّرها" }).click();
  await noura.setViewportSize({ width: 320, height: 568 });
  const sides = await characters(noura)
    .getByRole("button")
    .evaluateAll(all => all.map(one => one.getBoundingClientRect()).flatMap(({ left, right }) => [left, right]));
  expect(Math.min(...sides)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...sides)).toBeLessThanOrEqual(320);
  const taken = await takeAnother(noura);

  await host.getByRole("button", { name: "غيّرها" }).click();
  await expect(characters(host).getByRole("button", { name: taken, exact: true })).toBeDisabled();
});

test("a player who comes in the middle of a segment finds the characters behind their own face", async ({
  browser,
}) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  await choose(host, "المسابقة");
  const late = await newPhone(browser, link);
  await sitDown(late, "خالد");
  await late.getByRole("button", { name: "أنت", exact: true }).click();
  await takeAnother(late);
});
