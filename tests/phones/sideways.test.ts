import { expect, test, type Locator, type Page } from "@playwright/test";

import { addPeople, answersOn, bank, choose, optionsOf, press } from "./game.ts";
import { roomAbove, roomAboveBar } from "./measure.ts";

// why: the smallest phone, turned on its side. Whatever the host's bar hides there is as good as missing.
test.use({ viewport: { width: 568, height: 320 } });

const expectAboveBar = async (page: Page, parts: Locator[]) => {
  // why: what lands comes from a larger size, so it may reach under the bar for a moment.
  await expect(async () => {
    const rooms = await Promise.all(parts.map(async part => roomAboveBar(page, part)));
    expect(Math.min(...rooms)).toBeGreaterThanOrEqual(0);
  }).toPass();
};

const topicOn = async (page: Page) => {
  const shown = await page.getByRole("main").innerText();
  const topic = bank.topics.find(({ text }) => shown.includes(text));
  if (topic === undefined) throw new Error(`the bank has no topic for «${shown}»`);
  return page.getByRole("main").getByText(topic.text);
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
  await addPeople(page, ["عبدالرحمن", "نورة", "أبو عبدالعزيز", "سلطان", "أم عبدالله", "ريان", "جدي", "المهندسة"]);
  await choose(page, "أسرع إجابة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(6);
  await expectAboveBar(page, [optionsOf(page).last()]);
  const { right } = await answersOn(page);
  await press(page, "اكشف الجواب");
  const card = page.getByRole("status").filter({ hasText: "مين جاوب صح؟" });
  await expect(right).toBeInViewport({ ratio: 1 });
  await expect.poll(async () => roomAbove(card, right)).toBeGreaterThanOrEqual(0);
  await expectAboveBar(page, [card.getByRole("button", { name: "المهندسة" })]);
});
