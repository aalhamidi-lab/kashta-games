import { expect, type Page } from "@playwright/test";

import { addPeople, choose, dock, newPhone, openGame, optionsOf, press, stopRound } from "./game.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "ألقاب اللمّة";
const titlesOf = (page: Page) => page.getByRole("list", { name: "ألقاب الليلة" }).getByRole("listitem");

const answerOnce = async (host: Page, phones: Page[]) => {
  await choose(host, "المسابقة");
  await press(host, /^ابدأ/);
  // why: a question ends soon after the first answers, and a slow phone would answer the next one instead.
  await Promise.all(phones.map(async page => expect(optionsOf(page).first()).toBeEnabled({ timeout: 15_000 })));
  await Promise.all(phones.map(async page => optionsOf(page).first().click()));
  await expect(dock(host).getByRole("button", { name: /التالي/ })).toBeVisible();
};

test("everyone hears one title after another, each with its reason, and then the crowning is next", async ({
  browser,
}) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const phones = [host, ...players];
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });

  await choose(host, SEGMENT);
  await press(host, "وزّع الألقاب");
  await expect(host.getByText("العبوا مسابقة أول")).toBeVisible();

  await answerOnce(host, phones);
  await stopRound(host);
  await choose(host, SEGMENT);
  await press(host, "وزّع الألقاب");
  await Promise.all([...phones, screen].map(async page => expect(page.getByText("١ من ٣")).toBeVisible()));
  await Promise.all([...phones, screen].map(async page => expect(page.getByText("٢ من ٣")).toBeVisible()));
  await press(host, "اعرضها كلها");
  await Promise.all([...phones, screen].map(async page => expect(titlesOf(page)).toHaveCount(3)));
  await Promise.all([...phones, screen].map(async page => expect(page.getByText("قولوا ما شاء الله")).toBeVisible()));
  await Promise.all(
    phones.map(async (page, place) =>
      expect(titlesOf(page).first()).toContainText(["سعد", "نورة", "خالد"][place] ?? "")
    )
  );
  await press(host, "التتويج");
  await expect(host.getByRole("region", { name: "صناديق الجائزة" })).toBeVisible();
});

test("around one phone the titles come from the names that the host pressed", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["سعد", "نورة", "خالد"]);
  await choose(page, "المسابقة");
  await press(page, /^ابدأ/);
  await press(page, "اكشف الجواب");
  await page.getByRole("main").getByRole("button", { name: "نورة" }).click();
  await stopRound(page);
  await choose(page, SEGMENT);
  await press(page, "وزّع الألقاب");
  await press(page, "اعرضها كلها");
  await expect(titlesOf(page)).toHaveCount(3);
  await expect(titlesOf(page).filter({ hasText: "خالد" })).toContainText("حضور يحلّي الجلسة");
});
