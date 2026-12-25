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
  await Promise.all(phones.map(async page => optionsOf(page).first().click()));
  await expect(host.getByText("هذي آراءكم")).toBeVisible();

  await Promise.all(
    phones.map(async page => expect(page.getByText("ليش؟", { exact: true })).toBeVisible({ timeout: 15_000 }))
  );
  await expect(screen.getByText("ليش؟", { exact: true })).toBeVisible();
  const choice = chosen.split("\n").at(1) ?? chosen;
  await expect(screen.getByText(choice.trim(), { exact: true })).toBeVisible();
  await press(host, "ابدأ");
  await press(host, "انتهى الكلام");
  await expect(async () => {
    expect(await Promise.all(phones.map(async page => ratingOn(page).isVisible()))).toContain(true);
  }).toPass();
  const canRate = await Promise.all(phones.map(async page => ratingOn(page).isVisible()));
  const raters = phones.filter((_, place) => canRate[place]);
  expect(raters).toHaveLength(2);
  const ten = ratingOn(raters[0] ?? host).getByRole("button", { name: "١٠" });
  await expect(ten).toBeInViewport({ ratio: 1 });
  await Promise.all(raters.map(async page => ratingOn(page).getByRole("button", { name: "٨" }).click()));
  await expect(host.getByText("متوسط تقييم")).toBeVisible();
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
  await press(page, "اعرض النتيجة");
  await press(page, "مين يقول ليش؟");
  await press(page, "ابدأ");
  await press(page, "انتهى الكلام");
  const nine = ratingOn(page).getByRole("button", { name: "٩" });
  expect(await roomAboveBar(page, nine)).toBeGreaterThan(0);
  await nine.click();
  await expect(page.getByText("متوسط تقييم")).toBeVisible();
  await press(page, "أوقف");
  await page.waitForTimeout(500);
  await press(page, "أكيد؟");
  await expect(page.getByText("المركز الأول في الجولة: ٩ نقاط")).toBeVisible();
});
