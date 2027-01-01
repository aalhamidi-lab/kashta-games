import { expect, type Page } from "@playwright/test";

import { addPeople, choose, newPhone, openGame, optionsOf, press } from "./game.ts";
import { brokenWords, roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "وش تسوي لو؟";

const ratingOn = (page: Page) => page.getByRole("group", { name: "التقييم" });

test("after the votes one person says why, and the others rate it", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const phones = [host, ...players];
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await Promise.all(phones.map(async page => page.setViewportSize({ width: 320, height: 568 })));
  await choose(host, SEGMENT);
  await press(host, /ابدأ/);
  const first = optionsOf(host).first();
  await expect(first).toBeEnabled();
  const chosen = await first.innerText();
  await Promise.all(phones.map(async page => expect(optionsOf(page).first()).toBeEnabled()));
  await Promise.all(phones.map(async page => optionsOf(page).first().click()));
  await expect(host.getByText("هذي آراءكم")).toBeVisible();

  await Promise.all(
    phones.map(async page => expect(page.getByText("ليش؟", { exact: true })).toBeVisible({ timeout: 15_000 }))
  );
  await expect(screen.getByText("ليش؟", { exact: true })).toBeVisible();
  const choice = chosen.split("\n").at(1) ?? chosen;
  await expect(screen.getByText(choice.trim(), { exact: true })).toBeVisible();
  // why: the host has the most buttons at the bottom, and still has to see what the question is.
  await host.setViewportSize({ width: 375, height: 553 });
  expect(await roomAboveBar(host, host.getByText("ليش؟", { exact: true }))).toBeGreaterThan(0);
  await host.setViewportSize({ width: 320, height: 568 });
  expect(await roomAboveBar(host, host.getByText("ليش؟", { exact: true }))).toBeGreaterThan(0);
  await press(host, "ابدأ");
  await press(host, "انتهى الكلام");
  const canRate = async () => Promise.all(phones.map(async page => ratingOn(page).isVisible()));
  await expect.poll(async () => (await canRate()).filter(Boolean).length).toBe(2);
  const rating = await canRate();
  const raters = phones.filter((_, place) => rating[place]);
  const ten = ratingOn(raters[0] ?? host).getByRole("button", { name: "١٠" });
  await expect(ten).toBeInViewport({ ratio: 1 });
  await Promise.all(raters.map(async page => ratingOn(page).getByRole("button", { name: "٨" }).click()));
  await expect(host.getByText("الربع عطوا")).toBeVisible();
  await expect(host.getByText("باقي دورين")).toBeVisible();
  expect(await brokenWords(host.getByRole("main"))).toEqual([]);
  await press(host, "الموقف الجاي");
  await expect(optionsOf(host).first()).toBeEnabled();
});

test("one phone rates together, and the round can stop in the middle", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "نورة"]);
  await choose(page, SEGMENT);
  await press(page, /ابدأ/);
  await press(page, "الكل جاوب");
  await press(page, "مين يقول ليش؟");
  await press(page, "ابدأ");
  await press(page, "انتهى الكلام");
  const nine = ratingOn(page).getByRole("button", { name: "٩" });
  expect(await roomAboveBar(page, nine)).toBeGreaterThan(0);
  await nine.click();
  await expect(page.getByText("الربع عطوا")).toBeVisible();
  await press(page, "أوقف");
  const sheet = page.getByRole("dialog", { name: "اللفّة ما كملت" });
  await expect(sheet.getByText(/باقي واحد ما أخذ دوره/)).toBeVisible();
  await page.waitForTimeout(500);
  await sheet.getByRole("button", { name: "وقّفها" }).click();
  await expect(page.getByRole("heading", { name: "اللفّة ما كملت" })).toBeVisible();
  await expect(page.getByText(/نقاط «وش تسوي لو؟» محفوظة/)).toBeVisible();
});
