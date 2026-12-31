import { expect, type Browser, type Page } from "@playwright/test";

import { arabicNumber } from "#web/copy/arabic.ts";

import { addGuests, choose, dock, newPhone, openGame, press, stopRound } from "./game.ts";
import { lettersOn } from "./letters.ts";
import { test } from "./phone-test.ts";

const tableWithGuest = async (browser: Browser) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة"]);
  const [player = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await addGuests(host, ["جدي"]);
  return { host, player, screen };
};

const counted = (page: Page, no: number, total: number) =>
  expect(page.getByText(`${arabicNumber(no)} من ${arabicNumber(total)}`).first()).toBeVisible();

test("whoever has no phone gets a sky of their own on the host's phone", async ({ browser }) => {
  // why: two skies have to pass, and the phone goes to somebody and back.
  test.setTimeout(240_000);
  const { host, player, screen } = await tableWithGuest(browser);
  await choose(host, "افقع البالون");
  await expect(dock(host)).toContainText(arabicNumber(6));
  await press(host, /ابدأ/);
  await counted(player, 1, 6);
  await expect(host.getByText("الدور على جدي")).toBeVisible({ timeout: 45_000 });
  await expect(host.getByText("مرّروا الجوال")).toBeVisible();
  await expect(player.getByText("الدور على جدي")).toBeVisible();
  await expect(player.getByText("مرّروا الجوال")).toBeHidden();
  await expect(screen.getByText("الدور على جدي")).toBeVisible();
  await expect(host.getByRole("group", { name: "البالونات" }).getByRole("button").first()).toBeVisible({
    timeout: 12_000,
  });
  await expect(host.getByText("الدور الجاي للكل")).toBeVisible({ timeout: 45_000 });
  await press(host, "التالي");
  await expect(host.getByText("رجّعوا الجوال")).toBeVisible();
  await expect(player.getByText("رجّعوا الجوال")).toBeHidden();
  await stopRound(host);
});

const seesNoLetters = async (page: Page) => {
  await expect(page.getByText("جدي يدوّر الحين")).toBeVisible();
  await expect(lettersOn(page)).toBeHidden();
};

test("nobody sees the letters while somebody without a phone looks for the words", async ({ browser }) => {
  test.setTimeout(120_000);
  const { host, player, screen } = await tableWithGuest(browser);
  await choose(host, "وين الكلمة؟");
  await press(host, /ابدأ/);
  await expect(lettersOn(player)).toBeVisible({ timeout: 12_000 });
  await host.waitForTimeout(500);
  await press(host, "اكشف الكلمات");
  await press(host, "أكيد؟");
  await expect(host.getByText("الدور على جدي")).toBeVisible({ timeout: 30_000 });
  await expect(lettersOn(host)).toBeVisible({ timeout: 12_000 });
  await seesNoLetters(player);
  await seesNoLetters(screen);
});
