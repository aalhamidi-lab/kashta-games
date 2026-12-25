import { expect, type Page } from "@playwright/test";

import { answersOn, choose, openGame, optionsOf, press, questionOn } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const MARK = "isTheSameButton";

const markOptions = (page: Page) =>
  optionsOf(page).evaluateAll((all, mark) => {
    for (const option of all) Object.assign(option, { [mark]: true });
  }, MARK);

const markedOptions = (page: Page) =>
  optionsOf(page).evaluateAll((all, mark) => all.filter(option => mark in option).length, MARK);

const pointsOf = async (page: Page, name: string) => {
  await page.getByRole("button", { name: "النقاط" }).click();
  const row = page.getByRole("dialog").getByRole("listitem").filter({ hasText: name });
  const text = await row.innerText();
  await page.getByRole("button", { name: "إغلاق" }).click();
  return text;
};

test("three phones play a question together", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const [noura, khalid] = players;
  if (noura === undefined || khalid === undefined) throw new Error("the players did not arrive");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await Promise.all([host, noura, khalid].map(page => expect(optionsOf(page)).toHaveCount(4)));
  expect(await questionOn(noura)).toBe(await questionOn(khalid));

  await (await answersOn(noura)).right.click();
  await (await answersOn(khalid)).wrong.click();
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
  await expect(khalid.getByText("كفو عليك!")).toBeHidden();
  await expect.poll(() => pointsOf(khalid, "نورة")).toContain("١٠");
});

test("with only two phones the question waits for both", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura] = players;
  if (noura === undefined) throw new Error("the player did not arrive");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host).first()).toBeEnabled();
  await (await answersOn(noura)).right.click();
  await expect(noura.getByText(/وصل جوابك/).first()).toBeVisible();
  await host.waitForTimeout(2500);
  await (await answersOn(host)).right.click();
  await expect(host.getByText("كفو عليك!")).toBeVisible();
  await expect(noura.getByText("كفو عليك!")).toBeVisible();
});

test("a waiting phone keeps the same buttons under the finger", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const [noura] = players;
  if (noura === undefined) throw new Error("the player did not arrive");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host).first()).toBeEnabled();
  const count = await optionsOf(host).count();
  await markOptions(host);
  await optionsOf(noura).first().click();
  await expect(optionsOf(noura).and(noura.getByRole("button", { pressed: true }))).toHaveCount(1);
  await host.waitForTimeout(2500);
  expect(await markedOptions(host)).toBe(count);
});

// why: Safari leaves this much of a small iPhone, and an option under the host's bar looks as if it did not exist.
test("every option shows above the host's bar on a small phone", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await host.setViewportSize({ width: 320, height: 553 });
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host).last()).toBeEnabled();
  expect(await host.evaluate(() => scrollY)).toBe(0);
  expect(await roomAboveBar(host, optionsOf(host).last())).toBeGreaterThanOrEqual(0);
});

test("stopping a round asks first, even when the finger lands twice", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host).first()).toBeEnabled();
  // why: the page taps itself, because a slow machine brings a tap from outside after the question has gone away.
  const left = await host.getByRole("button", { name: "أوقف" }).evaluate(async (button: HTMLElement) => {
    const wait = async (ms: number) => new Promise(done => setTimeout(done, ms));
    button.click();
    await wait(120);
    button.click();
    await wait(600);
    const options = document.querySelectorAll('[aria-label="الخيارات"] button').length;
    button.click();
    return options;
  });
  expect(left, "two quick taps are one").toBeGreaterThan(0);
  await expect(optionsOf(host)).toHaveCount(0);
});

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
const numberIn = (text: string) => Number(text.replaceAll(/[٠-٩]/g, digit => String(DIGITS.indexOf(digit))));

const expectBarToMatch = async (page: Page, seconds: number) => {
  const { bar, count } = await page.getByRole("timer").evaluate(timer => ({
    bar: timer.querySelector<HTMLElement>("[style*='scaleX']")?.style.transform ?? "",
    count: timer.textContent,
  }));
  const left = Number(/scaleX\((?<share>[\d.]+)\)/.exec(bar)?.groups?.share) * seconds;
  expect(Math.abs(left - numberIn(count)), `the bar says ${left} and the number says ${count}`).toBeLessThan(1.2);
};

test("the time bar and the number agree", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host).first()).toBeEnabled();
  await expectBarToMatch(host, 30);
  await host.waitForTimeout(3000);
  await expectBarToMatch(host, 30);
  await host.waitForTimeout(3000);
  await expectBarToMatch(host, 30);
});

test("the game goes on after the host's page is closed", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const [noura, khalid] = players;
  if (noura === undefined || khalid === undefined) throw new Error("the players did not arrive");
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
  const first = await questionOn(noura);
  await host.close();

  await (await answersOn(noura)).right.click();
  await (await answersOn(khalid)).wrong.click();
  await expect(noura.getByText("كفو عليك!")).toBeVisible({ timeout: 25_000 });
  await expect.poll(() => questionOn(noura), { timeout: 15_000 }).not.toBe(first);
});

// why: the host's bar once lay over the last option of a tall phone whenever the question took a second line.
test("a host on a tall phone sees every option above the bar, under a long question too", async ({ browser }) => {
  const { host } = await openGame(browser, ["سعد", "نورة"]);
  await host.setViewportSize({ width: 412, height: 780 });
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host)).toHaveCount(4);
  await host.locator("main h2").evaluate(question => question.append(" وهذا كلام يطوّل السؤال لين يصير سطرين"));
  await expect.poll(async () => roomAboveBar(host, optionsOf(host).last())).toBeGreaterThanOrEqual(0);
});
