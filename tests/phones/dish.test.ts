import { expect, type Page } from "@playwright/test";

import { keyFor, LETTERS } from "#game/index.ts";

import { addGuests, addPeople, bank, choose, newPhone, openGame, pageWhere, press, questionOn } from "./game.ts";
import { brokenWords, roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "لا تملّحها!";

const lettersOn = (page: Page) => page.getByRole("group", { name: "الحروف" });
const key = (page: Page, letter: string) => lettersOn(page).getByRole("button", { name: letter, exact: true });
const statusOn = (page: Page) => page.getByRole("main").getByRole("status");

// what: the letters that are open before anyone has guessed.
const givenOn = async (page: Page) =>
  lettersOn(page)
    .getByRole("button", { name: /، صح$/ })
    .evaluateAll(keys => keys.map(one => one.getAttribute("aria-label")?.split("،")[0]));

// what: the hidden letters of the word on stage, found by its hint and its length, and those that are not in it.
const dishOn = async (page: Page) => {
  const hint = await questionOn(page);
  const cells = await page.getByRole("img", { name: /^الكلمة: / }).getAttribute("aria-label");
  const { length } = (cells ?? "").replace("الكلمة: ", "").split(" ");
  const word = bank.words.find(one => one.hint === hint && Array.from(one.word).length === length)?.word;
  if (word === undefined) throw new Error(`the bank has no word of ${length} letters like «${hint}»`);
  const given = await givenOn(page);
  const inWord = LETTERS.filter(letter => Array.from(word, keyFor).includes(letter));
  const good = inWord.filter(letter => !given.includes(letter));
  return { word, good, bad: LETTERS.filter(letter => !inWord.includes(letter)) };
};

const cookAmong = async (pages: Page[]) =>
  pageWhere(pages, async page => page.getByRole("heading", { name: "دورك!" }).isVisible());

test("the letters go around, and everyone sees what each one did", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة"]);
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, SEGMENT);
  await press(host, /ابدأ/);
  await expect(lettersOn(host)).toBeVisible();

  const everyone = [host, ...players];
  const { good, bad } = await dishOn(host);
  const [right = ""] = good;
  const [wrong = ""] = bad;
  const cook = await cookAmong(everyone);
  const other = everyone.find(page => page !== cook) ?? host;
  await expect(key(other, right)).toBeDisabled();
  await key(cook, right).click();
  await Promise.all([host, other, screen].map(async page => expect(statusOn(page)).toContainText(`«${right}» صح!`)));
  await expect(other.getByRole("heading", { name: "دورك!" })).toBeVisible();
  await key(other, wrong).click();
  await Promise.all([host, cook].map(async page => expect(statusOn(page)).toContainText("رشة ملح!")));
  await expect(screen.getByRole("img", { name: "الملح: ١ من ٧" })).toBeVisible();
  await expect(cook.getByRole("button", { name: `${wrong}، مو فيها` })).toBeDisabled();
});

const cookAll = async (page: Page, [letter, ...rest]: string[]): Promise<void> => {
  if (letter === undefined) return;
  await key(page, letter).click();
  await page.clock.runFor(2000);
  await cookAll(page, rest);
};

test("one phone cooks one dish and spoils the next", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "نورة"]);
  await page.clock.install();
  await choose(page, SEGMENT);
  await press(page, /ابدأ/);
  await page.clock.runFor(4000);
  const { word, good } = await dishOn(page);
  await cookAll(page, good);
  await expect(page.getByText("ضبطت الطبخة!")).toBeVisible();
  await expect(page.locator("[data-answer]")).toHaveText(word);

  await press(page, "التالي");
  await page.clock.runFor(4000);
  const { word: spoiled, bad } = await dishOn(page);
  await cookAll(page, bad.slice(0, 7));
  await expect(page.getByText(`الكلمة: ${spoiled}`)).toBeVisible();
});

for (const [width, height] of [
  [320, 568],
  [375, 553],
  [568, 320],
  [667, 331],
] as const) {
  test(`every letter has room above the bar on a screen of ${width} by ${height}`, async ({ browser }) => {
    const { host } = await openGame(browser, ["أبو عبدالرحمن"]);
    await addGuests(host, ["أم عبدالعزيز"]);
    await host.setViewportSize({ width, height });
    await choose(host, SEGMENT);
    await press(host, /ابدأ/);
    const last = lettersOn(host).getByRole("button").last();
    await expect(last).toBeVisible();
    expect(await roomAboveBar(host, last)).toBeGreaterThan(0);
    // why: with the names on top gone, a phone held sideways still has to say whose turn it is.
    const call = host.getByText(/^(دورك!|(الدور على|اضغط حرف) أ[بم])/).filter({ visible: true });
    await expect(call).toHaveCount(1);
    expect(await roomAboveBar(host, call)).toBeGreaterThan(0);
    const before = await last.boundingBox();
    const { bad } = await dishOn(host);
    await key(host, bad[0] ?? "").click();
    await expect(statusOn(host)).toContainText("رشة ملح!");
    expect(await last.boundingBox(), "the letters stay where they were").toEqual(before);
    expect(await brokenWords(host.getByRole("main"))).toEqual([]);
  });
}
