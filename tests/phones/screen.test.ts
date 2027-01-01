import { expect, type Browser, type Page } from "@playwright/test";

import { countryName } from "#content/countries.ts";

import {
  aroundOne,
  answersOn,
  bank,
  choose,
  newPhone,
  openGame,
  optionsOf,
  press,
  sitDown,
  questionOn,
} from "./game.ts";
import { brokenWords } from "./measure.ts";
import { answerWith, askedOn, globeOn } from "./on-globe.ts";
import { test } from "./phone-test.ts";

const SIDEWAYS = { width: 852, height: 393 };
const SMALLEST = { width: 667, height: 331 };
const ELEVEN = ["نورة", "خالد", "منيرة", "فهد", "أم خالد", "سلطان", "جدتي", "ريان", "هيا", "تركي", "المهندسة"];

const openScreen = async (browser: Browser, path: string) => {
  const page = await newPhone(browser, path);
  await page.setViewportSize(SIDEWAYS);
  return page;
};

const codeIn = (link: string) => new URL(link).searchParams.get("g") ?? "";
const crowdOn = (screen: Page) => screen.getByRole("list", { name: "اللاعبين", exact: true }).getByRole("listitem");
const choicesOn = (screen: Page) => screen.getByRole("list", { name: "الخيارات" }).getByRole("listitem");

// why: balloons fly in and out over the edges of their sky, so what is in it does not count as cut off.
const SKY = "[aria-label='البالونات']";

// what: everything on the screen that stands past one of its edges, or past the edge of the part that holds it.
const cutOff = (screen: Page) =>
  screen.locator("main, aside").evaluateAll(
    (parts, sky) =>
      parts
        .flatMap(part => [part, ...part.querySelectorAll<HTMLElement>("div, section, ul, ol, li, p, h1, h2, span")])
        .filter(one => one.closest(sky) === null)
        .filter(one => {
          const { left, right, top, bottom } = one.getBoundingClientRect();
          const isPast = left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1;
          const hides = getComputedStyle(one).overflowY === "hidden" && getComputedStyle(one).textOverflow === "clip";
          const isFull = one.scrollHeight > one.clientHeight + 2 || one.scrollWidth > one.clientWidth + 2;
          return isPast || (hides && isFull);
        })
        .map(one => `${one.tagName}: ${one.textContent.slice(0, 40)}`),
    SKY
  );

test("the screen shows the way in, then the question, then who got it right", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة", "خالد"]);
  const [noura, khalid] = players;
  if (noura === undefined || khalid === undefined) throw new Error("the players did not arrive");
  const screen = await openScreen(browser, `/tv?g=${codeIn(link)}`);
  await expect(crowdOn(screen)).toHaveCount(3);
  await expect(screen.getByText(codeIn(link), { exact: true })).toBeVisible();
  await expect(screen.getByRole("img", { name: "باركود رابط اللعبة" })).toBeVisible();
  await expect.poll(() => cutOff(screen)).toEqual([]);
  // why: the smallest iPhone has the least room beside the code to scan.
  await screen.setViewportSize(SMALLEST);
  await expect.poll(() => cutOff(screen)).toEqual([]);
  await screen.setViewportSize(SIDEWAYS);

  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
  await expect(choicesOn(screen)).toHaveCount(4);
  expect(await questionOn(screen)).toBe(await questionOn(noura));
  await expect.poll(() => cutOff(screen)).toEqual([]);

  await (await answersOn(noura)).right.click();
  await (await answersOn(khalid)).wrong.click();
  const verdict = screen.getByRole("main").getByRole("status");
  await expect(verdict).toContainText("نورة");
  await expect(verdict).not.toContainText("خالد");
  const asked = await questionOn(screen);
  const { reference = "" } = bank.questions.find(({ text }) => text === asked) ?? {};
  const source = screen.getByRole("main").getByText(reference);
  await expect(source).toBeVisible();
  // why: it was there before in small grey letters, and nobody on the sofa could read it.
  const sizes = [source, screen.getByRole("main").getByRole("heading").last()].map(async one =>
    one.evaluate(text => Number.parseFloat(getComputedStyle(text).fontSize))
  );
  const [small = 0, large = 1] = await Promise.all(sizes);
  expect(small / large).toBeGreaterThan(0.6);
  await expect(screen.getByRole("complementary")).toContainText("١٠");
});

// what: how many faces stand on the face beside them, or on the one below.
const crowdedOn = (screen: Page) =>
  crowdOn(screen).evaluateAll(people => {
    const faces = people.map(one => (one.firstElementChild ?? one).getBoundingClientRect());
    const isOn = (one: DOMRect, other: DOMRect) =>
      one !== other &&
      one.left < other.right &&
      other.left < one.right &&
      one.top < other.bottom &&
      other.top < one.bottom;
    return faces.filter(one => faces.some(other => isOn(one, other))).length;
  });

test("whoever waits sees every segment, on the television and on a player's phone", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  const screen = await openScreen(browser, `/tv?g=${codeIn(link)}`);
  const contests = screen.getByRole("list", { name: "مسابقات" });
  await expect(contests.getByRole("listitem")).toHaveCount(12);
  const games = screen.getByRole("list", { name: "ألعاب" });
  await expect(games.getByRole("listitem")).toHaveCount(8);
  await expect(games).toContainText("قرّبت!");
  await expect(screen.getByRole("list", { name: "سوالف" })).toContainText("ضحّكنا!");

  await noura.getByRole("button", { name: /^لا تملّحها!/ }).click();
  const about = noura.getByRole("dialog", { name: "لا تملّحها!" });
  await expect(about.getByRole("listitem").first()).toContainText("كلمة مخفية");
  await about.getByRole("button", { name: "إغلاق" }).click();
  await expect(host.getByRole("heading", { name: "وش نلعب؟" })).toHaveCount(0);

  await choose(host, "لا تملّحها!");
  await expect(noura.getByRole("heading", { name: "وش نلعب؟" })).toHaveCount(0);
  await expect(contests).toHaveCount(0);
  const points = screen.getByRole("list", { name: "توزيع النقاط" }).getByRole("listitem");
  await expect(points).toHaveCount(2);
  // why: the other three say how to play.
  await expect(screen.getByRole("main").getByRole("listitem")).toHaveCount(5);
});

test("twelve people have room on the smallest phone held sideways", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  await press(host, "الإدارة");
  const tools = host.getByRole("dialog");
  await tools.getByRole("button", { name: "الإعدادات" }).click();
  await tools.getByRole("button", { name: "زوّد" }).click({ clickCount: 4 });
  await tools.getByRole("button", { name: "إغلاق" }).click();
  const screen = await openScreen(browser, `/tv?g=${codeIn(link)}`);
  await screen.setViewportSize(SMALLEST);
  await Promise.all(ELEVEN.map(async name => sitDown(await newPhone(browser, link), name)));
  await expect(crowdOn(screen)).toHaveCount(12);
  await expect.poll(() => crowdedOn(screen)).toBe(0);
  await expect.poll(() => cutOff(screen)).toEqual([]);
  // why: around one phone the same twelve are a list of names beside the segments.
  await host.getByRole("button", { name: "من جوال واحد" }).click();
  await expect(screen.getByText("و٥ لاعبين غيرهم")).toBeVisible();
  await expect.poll(() => cutOff(screen)).toEqual([]);
});

// why: the screen measures itself to fit, and a phone that asks for less motion once gave it sizes that were out of date.
test("the text is as large on a phone that asks for less motion", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  const path = `/tv?g=${codeIn(link)}`;
  const [lively, calm] = await Promise.all([openScreen(browser, path), openScreen(browser, path)]);
  await lively.emulateMedia({ reducedMotion: "no-preference" });
  await calm.emulateMedia({ reducedMotion: "reduce" });
  await choose(host, "المسابقة");
  const sizeOn = (screen: Page) =>
    screen.getByRole("heading", { name: "المسابقة" }).evaluate(title => getComputedStyle(title).fontSize);
  await expect(async () => expect(await sizeOn(calm)).toBe(await sizeOn(lively))).toPass();
});

test("nothing is cut off while one phone goes around", async ({ browser }) => {
  const { host, link } = await openGame(browser, ["سعد"]);
  const screen = await openScreen(browser, `/tv?g=${codeIn(link)}`);
  await aroundOne(host, ["نورة بنت عبدالرحمن"]);
  await choose(host, "افقع البالون");
  await press(host, /ابدأ/);
  await expect(screen.getByText(/^الدور على/)).toBeVisible();
  const sky = screen.getByRole("group", { name: "البالونات" });
  // why: the countdown is over in eight seconds, and what comes after it must not pass for it.
  await expect.poll(async () => [...(await cutOff(screen)), await sky.isVisible()]).toEqual([false]);
  await expect(sky).toBeVisible();
  await expect.poll(() => cutOff(screen)).toEqual([]);
});

test("the globe fits on the smallest phone held sideways, with the answer and who pressed where", async ({
  browser,
}) => {
  const { host, players, link } = await openGame(browser, ["أبو عبدالرحمن بن عبدالعزيز", "نورة"]);
  const [noura = host] = players;
  const screen = await openScreen(browser, `/tv?g=${codeIn(link)}`);
  await screen.setViewportSize(SMALLEST);
  await choose(host, "وين الدولة");
  await press(host, /ابدأ/);
  await expect(globeOn(noura)).toBeVisible();
  // why: Safari rounds the edge of the frame around the globe to a whole pixel, and then counts a hair as out of sight.
  await expect(globeOn(screen)).toBeInViewport({ ratio: 0.99 });
  await expect.poll(() => cutOff(screen)).toEqual([]);
  const { country, near } = await askedOn(noura);
  await answerWith(noura, near);
  await answerWith(host, near);
  const main = screen.getByRole("main");
  await expect(main.getByText(countryName(country), { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(main.getByText(countryName(near), { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(main.getByRole("status")).toContainText("نورة");
  await expect.poll(() => cutOff(screen)).toEqual([]);
  // why: the points beside the name once left the clock so little width that its words broke into letters.
  expect(await brokenWords(main.locator("header"))).toEqual([]);
});

test("a television without a link asks for the code", async ({ browser }) => {
  const { link } = await openGame(browser, ["سعد"]);
  const screen = await openScreen(browser, "/tv");
  const enter = async (code: string) => {
    await screen.getByRole("textbox", { name: "رمز اللعبة" }).fill(code);
    await screen.getByRole("button", { name: "اعرض اللعبة" }).click();
  };
  await enter("ZZZZZ");
  await expect(screen.getByRole("heading", { name: "وين راحت؟" })).toBeVisible();
  await enter(codeIn(link).toLowerCase());
  await expect(crowdOn(screen)).toHaveText([/سعد/]);
});

test("a host who shows the screen from their own phone runs the game from it", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  await press(host, "الإدارة");
  await host.getByRole("button", { name: "الشاشة" }).click();
  await host.getByRole("button", { name: "اعرضها من هذا الجوال" }).click();
  const turnIt = host.getByRole("heading", { name: "اقلب الجوال بالعرض" });
  await expect(turnIt).toBeVisible();
  await host.setViewportSize(SIDEWAYS);
  await expect(turnIt).toBeHidden();

  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(noura).first()).toBeEnabled();
  await expect(choicesOn(host).first()).toBeVisible();
  await host.getByRole("button", { name: "ارجع للعبة" }).click();
  await expect(optionsOf(host).first()).toBeEnabled();
});
