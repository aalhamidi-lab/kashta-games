import { expect, type Browser, type Page } from "@playwright/test";

import {
  addPeople,
  answersOn,
  choose,
  dock,
  newPhone,
  openGame,
  optionsOf,
  press,
  pressAndConfirm,
  sitDown,
  stopRound,
} from "./game.ts";
import { test } from "./phone-test.ts";

const APPLAUSE_SECONDS = 2;
// what: longer than any soft effect, and shorter than the clapping, the buzzer and the shaker.
const SOFT_SECONDS = 0.3;

const effectsOn = async (page: Page) => {
  const noted = await page.evaluate(() => document.documentElement.dataset.effects ?? "");
  return noted.split(" ").filter(Boolean).map(Number);
};
const heard = async (page: Page) => (await effectsOn(page)).length;
const longest = async (page: Page, after = 0) => Math.max(0, ...(await effectsOn(page)).slice(after));

const listener = async (browser: Browser, path: string) => {
  const phone = await newPhone(browser);
  await phone.addInitScript({ path: "tests/note-nasheed.js" });
  await phone.goto(path);
  return phone;
};

test("every press makes one sound, a sheet makes its own, and a silenced phone makes none", async ({ browser }) => {
  const phone = await listener(browser, "/solo");
  await phone.getByRole("button", { name: "الفقرات", exact: true }).click();
  await phone.getByRole("button", { name: "إغلاق" }).click();
  await phone.waitForTimeout(600);

  const before = await heard(phone);
  const sheet = phone.getByRole("dialog");
  await phone.getByRole("button", { name: "الفقرات", exact: true }).click();
  await expect(sheet).toBeVisible();
  await expect.poll(async () => heard(phone)).toBe(before + 1);
  await phone.waitForTimeout(600);
  await sheet.getByRole("button", { name: "إغلاق" }).click();
  await expect.poll(async () => heard(phone)).toBe(before + 2);

  await phone.getByRole("button", { name: "الأصوات" }).click();
  await phone.waitForTimeout(600);
  await phone.getByRole("button", { name: "الفقرات", exact: true }).click();
  await expect(sheet).toBeVisible();
  await phone.waitForTimeout(300);
  expect(await heard(phone)).toBe(before + 2);
});

test("no applause, buzzer or shaker sounds beside a verse", async ({ browser }) => {
  const phone = await listener(browser, "/solo");
  await addPeople(phone, ["سعد", "نورة"]);
  await choose(phone, "أكمل الآية");
  await press(phone, /^ابدأ/);
  await expect(optionsOf(phone).first()).toBeVisible();
  await phone.waitForTimeout(900);
  const before = await heard(phone);
  await pressAndConfirm(dock(phone).getByRole("button", { name: "اكشف الجواب" }));
  await expect(dock(phone).getByRole("button", { name: /التالي/ })).toBeVisible();
  await phone.waitForTimeout(400);
  expect(await longest(phone, before)).toBeLessThan(SOFT_SECONDS);
});

test("whoever comes in on the results does not applaud alone", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد", "نورة"]);
  const early = await listener(browser, link);
  await sitDown(early, "فهد");
  await choose(host, "المسابقة");
  await press(host, /^ابدأ/);
  await expect(optionsOf(host).first()).toBeEnabled();
  const { right } = await answersOn(host);
  await right.click();
  await pressAndConfirm(dock(host).getByRole("button", { name: "اكشف الجواب" }));
  await host.waitForTimeout(500);
  await stopRound(host);
  await expect.poll(async () => longest(early)).toBeGreaterThan(APPLAUSE_SECONDS);

  const late = await listener(browser, link);
  await sitDown(late, "ريم");
  await late.waitForTimeout(500);
  expect(await longest(late)).toBeLessThan(SOFT_SECONDS);
});
