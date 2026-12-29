import { expect, type Locator, type Page } from "@playwright/test";

import {
  addGuests,
  addPeople,
  answersOn,
  bank,
  choose,
  dock,
  openGame,
  optionsOf,
  OWNERS_TOPIC,
  press,
  pressAndConfirm,
  questionOn,
  stopRound,
} from "./game.ts";
import { roomAboveBar, sightOf } from "./measure.ts";
import { test } from "./phone-test.ts";

const EIGHT = ["عبدالرحمن", "نورة", "أبو عبدالعزيز", "سلطان", "أم عبدالله", "ريان", "جدي", "المهندسة"];

// why: the smallest phone, turned on its side. Whatever the host's bar hides there is as good as missing.
test.use({ viewport: { width: 568, height: 320 } });

const expectAboveBar = async (page: Page, parts: Locator[]) => {
  // why: what lands comes from a larger size, so it may reach under the bar for a moment.
  await expect(async () => {
    const rooms = await Promise.all(parts.map(async part => roomAboveBar(page, part)));
    expect(Math.min(...rooms)).toBeGreaterThanOrEqual(0);
  }).toPass();
};

const expectAboveCard = async (card: Locator, answer: Locator) => {
  await expect.poll(async () => sightOf(answer, card)).toBe("in sight");
  await expect(answer).toBeInViewport({ ratio: 1 });
};
const cardOn = (page: Page) => page.getByRole("status").filter({ hasText: "مين جاوب صح؟" });

const topicOn = async (page: Page) => {
  const shown = await page.getByRole("main").innerText();
  const topic = [...bank.topics.map(({ text }) => text), OWNERS_TOPIC].find(text => shown.includes(text));
  if (topic === undefined) throw new Error(`the bank has no topic for «${shown}»`);
  return page.getByRole("main").getByText(topic);
};

test("whoever opens a game sees where to write their name", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "ابدأ لعبة جديدة" }).click();
  await expect(page.getByRole("textbox", { name: "اسمك" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "ادخل اللعبة" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "أدير بس، ما ألعب" })).toBeInViewport({ ratio: 1 });
});

test("a talk shows who speaks, the topic, the numbers and the average", async ({ page }) => {
  await page.goto("/solo");
  await expectAboveBar(page, [page.getByRole("textbox", { name: "اسم اللاعب" })]);
  await addPeople(page, ["أبو عبدالرحمن بن عبدالعزيز", "أم عبداللطيف بنت عبدالرحمن"]);
  await choose(page, "اسحب وسولف");
  await press(page, "اسحب");
  const speaker = page.getByRole("main").getByRole("heading", { level: 2 });
  const topic = await topicOn(page);
  await expectAboveBar(page, [speaker, topic]);
  await press(page, "ابدأ");
  await press(page, "انتهى الكلام");
  const numbers = page.getByRole("group", { name: "التقييم" }).getByRole("button");
  await expect(numbers).toHaveCount(10);
  await expectAboveBar(page, [speaker, topic, numbers.last()]);
  await numbers.nth(8).click();
  await expect(numbers).toHaveCount(0);
  await expectAboveBar(page, [speaker, topic, page.getByRole("main").getByText("٩", { exact: true })]);
});

test("a race shows its six options, and the right one stays above the names", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, EIGHT);
  await choose(page, "أسرع إجابة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(6);
  await expectAboveBar(page, [optionsOf(page).last()]);
  const { right } = await answersOn(page);
  await press(page, "اكشف الجواب");
  await expectAboveCard(cardOn(page), right);
  await expectAboveBar(page, [cardOn(page).getByRole("button", { name: "المهندسة" })]);
});

test("the right one comes into sight in a browser that drops the glide to it", async ({ page }) => {
  await page.addInitScript(() => {
    const scroll = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function dropGlides(options) {
      if (typeof options !== "object" || options.behavior !== "smooth") scroll.call(this, options);
    };
  });
  await page.goto("/solo");
  await addPeople(page, EIGHT);
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(4);
  const { right } = await answersOn(page);
  await press(page, "اكشف الجواب");
  await expectAboveCard(cardOn(page), right);
});

test.describe("on a phone that did not ask for less motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  // why: Safari drops a glide only now and then, so a single answer would not show it.
  test("the right one comes into sight in one question after another", async ({ page }) => {
    const playOn = async (left: number): Promise<void> => {
      await expect(optionsOf(page)).toHaveCount(6);
      const [{ right }, question] = await Promise.all([answersOn(page), questionOn(page)]);
      await press(page, "اكشف الجواب");
      await expectAboveCard(cardOn(page), right);
      if (left === 1) return;
      await press(page, "التالي");
      await expect.poll(async () => questionOn(page)).not.toBe(question);
      await playOn(left - 1);
    };
    await page.goto("/solo");
    await addPeople(page, EIGHT);
    await choose(page, "أسرع إجابة");
    await press(page, /ابدأ/);
    await playOn(5);
  });
});

test("the line and the word show whole above eight names, also after the phone is turned", async ({ page }) => {
  const turn = async () => {
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
    await page.setViewportSize({ width: height, height: width });
  };
  await page.goto("/solo");
  await addPeople(page, EIGHT);
  const card = cardOn(page);
  await choose(page, "رتّب البيت");
  await press(page, /ابدأ/);
  await press(page, "اكشف الجواب");
  await expect(card).toBeVisible();
  const shown = await page.getByRole("main").innerText();
  const [first = "", second = ""] = bank.lines.find(({ halves }) => shown.includes(halves[0]))?.halves ?? [];
  const expectLine = async () => {
    await expectAboveCard(card, page.getByRole("main").getByText(first));
    await expectAboveCard(card, page.getByRole("main").getByText(second));
  };
  await expectLine();
  await turn();
  await expectLine();
  await stopRound(page);

  await choose(page, "تخمين الكلمة");
  await press(page, /ابدأ/);
  await press(page, "اكشف الجواب");
  const word = page.getByRole("img", { name: /^الكلمة/ });
  await expectAboveCard(card, word);
  await turn();
  await expectAboveCard(card, word);
  await expectAboveBar(page, [card.getByRole("button", { name: "المهندسة" })]);
});

test("a host who plays sees the right answer above their own result and the names", async ({ browser }) => {
  const { host } = await openGame(browser, ["أبو فهد"]);
  await host.setViewportSize({ width: 568, height: 320 });
  await addGuests(host, EIGHT.slice(1));
  await choose(host, "المسابقة");
  await press(host, /ابدأ/);
  await expect(optionsOf(host)).toHaveCount(4);
  const { right } = await answersOn(host);
  await press(host, "اكشف الجواب");
  const card = host.getByRole("status").filter({ hasText: "جاوب صح بدون جوال؟" });
  await expectAboveCard(card, right);
  await expect(card.getByText("فاتك السؤال")).toBeInViewport({ ratio: 1 });
  // why: whoever does not fit can be scrolled to, and pressing them moves nobody.
  const last = card.getByRole("button", { name: "المهندسة" });
  await last.click();
  await expect(last).toContainText("+١٠");
  await expectAboveBar(host, [last]);
});

test("whoever holds the bomb sees the question with all its answers", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["أبو عبدالرحمن بن عبدالعزيز", "أم عبداللطيف بنت عبدالرحمن"]);
  await choose(page, "القنبلة");
  await press(page, "ابدأ الجولة");
  await page.waitForTimeout(500);
  await press(page, "ولّعها");
  await expect(optionsOf(page)).toHaveCount(4);
  await expectAboveBar(page, [page.getByText(/^القنبلة عند/), optionsOf(page).last()]);
});

test("whoever looks for the true answer sees them all, and the button once one is chosen", async ({ browser }) => {
  const { host, players } = await openGame(browser, ["سعد", "نورة", "فهد"]);
  const [noura = host] = players;
  await choose(host, "مشّها عليهم!");
  await press(host, "ابدأ الجولة");
  await host.waitForTimeout(500);
  await pressAndConfirm(dock(host).getByRole("button", { name: "اقفل الكتابة" }));
  await host.waitForTimeout(500);
  await press(host, "اعرضها للكل");
  const answers = noura.getByRole("group", { name: "الأجوبة" }).getByRole("button");
  await expect(answers).toHaveCount(4);
  await expect(answers.last()).toBeInViewport({ ratio: 1 });
  await answers.last().click();
  await expect(noura.getByRole("button", { name: "هذا هو الصحيح" })).toBeInViewport({ ratio: 1 });
  await expect(answers.last()).toBeInViewport({ ratio: 1 });
});
