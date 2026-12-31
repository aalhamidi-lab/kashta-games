import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import * as v from "valibot";

import { BankSchema, type Bank } from "#content/schema.ts";

const bundled = v.parse(BankSchema, JSON.parse(readFileSync("src/content/bank.json", "utf8")));

const looksOf = ({ hint, word }: Bank["words"][number]) => `${hint} ${Array.from(word).length}`;

// why: a phone is never told the word, so a test finds it by its hint and length, and only one word may fit them.
const words = [...new Map(bundled.words.map(word => [looksOf(word), word])).values()];
export const bank = { ...bundled, words };
// why: the owner's test adds it to the one site that all the tests share, so any talk may draw it.
export const OWNERS_TOPIC = "موضوع من الاختبار";
export const TWIN_WORDS = bundled.words.filter(word => !words.includes(word)).map(({ id }) => id);

export const newPhone = async (browser: Browser, path = "/") => {
  // why: only sixty games start behind one address in a while, and all these phones are on one machine.
  const context = await browser.newContext({ extraHTTPHeaders: { "cf-connecting-ip": randomUUID() } });
  const page = await context.newPage();
  await page.goto(path);
  return page;
};

export const sitDown = async (page: Page, name: string) => {
  await page.getByRole("textbox", { name: "اسمك" }).fill(name);
  await page.getByRole("button", { name: "ادخل اللعبة" }).click();
  await page.getByRole("button", { name: "أنت", exact: true }).waitFor();
};

// what: the first name opens the game and hosts it, and everyone else joins by the link.
export const openGame = async (browser: Browser, [hostName = "سعد", ...names]: string[]) => {
  const host = await newPhone(browser);
  await host.getByRole("button", { name: "ابدأ لعبة جديدة" }).click();
  await sitDown(host, hostName);
  const link = host.url();
  const players = await Promise.all(
    names.map(async name => {
      const page = await newPhone(browser, link);
      await sitDown(page, name);
      return page;
    })
  );
  return { host, players, link };
};

export const addPeople = async (page: Page, names: string[]) => {
  const [name, ...rest] = names;
  if (name === undefined) return;
  await page.getByRole("textbox", { name: "اسم اللاعب" }).fill(name);
  await page.getByRole("button", { name: "ضيفه" }).click();
  await addPeople(page, rest);
};

export const dock = (page: Page) => page.getByRole("navigation");
const pressedAt = new WeakMap<Page, number>();

// why: the bar takes two presses within 400 ms for one finger that landed twice, and a test is faster than that.
export const press = async (page: Page, name: string | RegExp) => {
  const since = Date.now() - (pressedAt.get(page) ?? 0);
  if (since < 500) await page.waitForTimeout(500 - since);
  await dock(page).getByRole("button", { name }).click();
  pressedAt.set(page, Date.now());
};

const fillGuests = async (sheet: Locator, names: string[]) => {
  const [name, ...rest] = names;
  if (name === undefined) return;
  await sheet.getByRole("textbox", { name: "اسم لاعب بدون جوال" }).fill(name);
  await sheet.getByRole("button", { name: "ضيفه" }).click();
  await sheet.getByRole("listitem").filter({ hasText: name }).waitFor();
  await fillGuests(sheet, rest);
};

export const addGuests = async (page: Page, names: string[]) => {
  await press(page, "الإدارة");
  await fillGuests(page.getByRole("dialog"), names);
  await page.getByRole("dialog").getByRole("button", { name: "إغلاق" }).click();
};

// why: «أكيد؟» stays for a few seconds only, and a slow machine may take longer than that between two presses.
export const pressAndConfirm = async (button: Locator) =>
  button.evaluate(async (element: HTMLElement) => {
    element.click();
    await new Promise(done => setTimeout(done, 600));
    element.click();
  });

export const stopRound = async (page: Page) => pressAndConfirm(dock(page).getByRole("button", { name: "أوقف" }));

export const choose = async (page: Page, segment: string) => {
  await press(page, "الفقرات");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: new RegExp(segment) })
    .click();
  // why: the bar has new buttons now, and for 400 ms it takes a press for the second half of a double tap.
  await page.waitForTimeout(500);
};

export const optionsOf = (page: Page) => page.getByRole("group", { name: "الخيارات" }).getByRole("button");

const plain = (text: string) => text.replaceAll(/\s+/g, " ").trim();
export const questionOn = async (page: Page) => plain(await page.locator("main h2").first().innerText());

// what: where the right answer stands on this phone, and one wrong option beside it.
export const answersOn = async (page: Page) => {
  const asked = await questionOn(page);
  const answer = bank.questions.find(({ text }) => plain(text) === asked)?.answer;
  if (answer === undefined) throw new Error(`the bank has no question like «${asked}»`);
  const texts = await optionsOf(page).evaluateAll(all => all.map(option => option.textContent));
  // why: each option starts with its letter.
  const right = texts.findIndex(text => plain(text.slice(1)) === plain(answer));
  return { right: optionsOf(page).nth(right), wrong: optionsOf(page).nth(right === 0 ? 1 : 0) };
};

// why: every phone hears of a turn in its own time, and the slowest one may be the one that is looked for.
export const pageWhere = async (pages: Page[], isIt: (page: Page) => Promise<boolean>): Promise<Page> => {
  const look = async () => Promise.all(pages.map(isIt));
  await expect.poll(async () => (await look()).filter(Boolean).length, "exactly one phone has it").toBe(1);
  const found = await look();
  return pages.find((_, place) => found[place]) ?? pageWhere(pages, isIt);
};
