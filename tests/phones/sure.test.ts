import { expect, type Page } from "@playwright/test";

import {
  addPeople,
  answersOn,
  bank,
  choose,
  newPhone,
  openGame,
  optionsOf,
  press,
  questionOn,
  stopRound,
} from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SEGMENT = "من الرابح الأكبر";

const amountsOn = (page: Page) => page.getByRole("group", { name: "كم ثقتك" }).getByRole("button");
const say = async (page: Page, amount: "٥" | "١٠" | "٢٠") => amountsOn(page).filter({ hasText: amount }).click();
const groupOn = (page: Page, amount: string) =>
  page.getByRole("main").getByRole("listitem").filter({ hasText: amount });
const resultOn = (page: Page) => page.getByRole("main").getByRole("status");

const answer = async (page: Page, isRight: boolean) => {
  await expect(optionsOf(page)).toHaveCount(4);
  const { right, wrong } = await answersOn(page);
  await (isRight ? right : wrong).click();
};

test("everyone says how sure they are, sees the others, and only then the question", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "منيرة", "نورة"]);
  const [second = host, third = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, SEGMENT);
  await press(host, /ابدأ/);
  await expect(amountsOn(host)).toHaveCount(3);
  // why: a question that is on the page already would tell the quick ones how sure they can be.
  const known = bank.questions.map(({ text }) => text);
  const told = await Promise.all([host, screen].map(async page => page.getByRole("main").innerText()));
  expect(known.filter(text => told.some(shown => shown.includes(text)))).toEqual([]);

  await say(second, "٢٠");
  await expect(second.getByText("وصل اختيارك، ننتظر الباقين")).toBeVisible();
  await expect(amountsOn(second).first()).toBeDisabled();
  await Promise.all([say(host, "١٠"), say(third, "٥")]);
  await Promise.all([
    expect(groupOn(third, "أكيد!").getByText("منيرة")).toBeVisible(),
    expect(groupOn(screen, "غالبًا").getByText("سعد")).toBeVisible(),
    expect(groupOn(screen, "أكيد!").getByText("منيرة")).toBeVisible(),
  ]);

  await Promise.all([answer(host, false), answer(second, true)]);
  // why: whoever is slow would lose by it, so this one waits for everybody.
  await expect(third.getByText("اختر جوابك، عليه ٥ نقاط")).toBeVisible();
  await answer(third, true);
  await expect(resultOn(second)).toContainText("كفو عليك!");
  await expect(resultOn(second)).toContainText("+٢٠");
  await expect(resultOn(second)).toContainText("معك ٤٠ نقطة");
  await expect(resultOn(host)).toContainText("ما صابت");
  await expect(resultOn(host)).toContainText("معك ١٠ نقاط");
  await expect(resultOn(screen)).toContainText("منيرة");
  await expect(resultOn(screen)).toContainText("+٢٠");
  const reckoning = third.getByRole("list", { name: "كم زاد وكم نقص" });
  // why: the most daring come out last, whether they won or lost, so the order gives nothing away.
  await expect(reckoning.getByRole("listitem").last()).toContainText("+٢٠");
  await expect(reckoning.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
});

test("the end tells what everyone won and lost, and not only what is left", async ({ browser }) => {
  const { host, players, link } = await openGame(browser, ["سعد", "نورة"]);
  const [noura = host] = players;
  const screen = await newPhone(browser, `/tv?g=${new URL(link).searchParams.get("g") ?? ""}`);
  await screen.setViewportSize({ width: 1280, height: 720 });
  await choose(host, SEGMENT);
  await expect(noura.getByRole("list", { name: "توزيع النقاط" })).toContainText("تبدأ فيها الجولة");
  await expect(screen.getByRole("list", { name: "توزيع النقاط" })).toContainText("تبدأ فيها الجولة");
  await press(host, /ابدأ/);
  const play = async (amount: "١٠" | "٢٠", isRight: boolean) => {
    await Promise.all([say(noura, amount), say(host, "٥")]);
    await Promise.all([answer(noura, isRight), answer(host, true)]);
    await expect(resultOn(noura)).toContainText(isRight ? "كفو عليك!" : "ما صابت");
  };
  await play("١٠", true);
  await press(host, "التالي");
  await play("٢٠", false);
  await stopRound(host);
  const row = noura.getByRole("main").getByRole("listitem").filter({ hasText: "نورة" });
  await expect(row).toContainText("مكسب ١٠ وخسارة ٢٠");
  await expect(noura.getByText("كل واحد بدأ الجولة ومعه ٢٠")).toBeVisible();
  await expect(screen.getByRole("list", { name: "نقاط الجولة" })).toContainText("مكسب ١٠ وخسارة ٢٠");
});

test("whoever has lost everything still plays, for five that cost nothing", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد"]);
  await page.clock.install();
  await choose(page, SEGMENT);
  await press(page, "ابدأ ٥ أسئلة");
  await page.clock.fastForward(4000);
  await say(page, "٢٠");
  await page.clock.fastForward(1200);
  await answer(page, false);
  await expect(resultOn(page)).toContainText("ما صابت");
  await page.clock.fastForward(1000);
  await press(page, "التالي");
  await page.clock.fastForward(4000);
  await expect(page.getByText("خلصت نقاطك في الجولة، وتقدر تلعب بخمس من عندنا")).toBeVisible();
  await expect(amountsOn(page).filter({ hasText: "٢٠" })).toBeDisabled();
  await expect(amountsOn(page).filter({ hasText: "١٠" })).toBeDisabled();
  await page.setViewportSize({ width: 568, height: 320 });
  await expect.poll(async () => roomAboveBar(page, amountsOn(page).last())).toBeGreaterThanOrEqual(0);
  await say(page, "٥");
  await page.clock.fastForward(1200);
  await answer(page, true);
  await expect(resultOn(page)).toContainText("+٥");
});

for (const [width, height] of [
  [320, 568],
  [375, 553],
  [568, 320],
] as const) {
  test(`one phone goes around, and all of it shows above the bar of ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/solo");
    await addPeople(page, ["أبو عبدالرحمن", "نورة"]);
    await page.clock.install();
    await choose(page, SEGMENT);
    await press(page, "ابدأ دورين");
    await expect(page.getByText("مرّروا الجوال")).toBeVisible();
    await page.clock.fastForward(9000);
    await expect(amountsOn(page)).toHaveCount(3);
    expect(await roomAboveBar(page, amountsOn(page).last())).toBeGreaterThanOrEqual(0);
    expect(await roomAboveBar(page, page.getByText("الصح يزيدك اللي تختاره، والغلط ينقصك"))).toBeGreaterThanOrEqual(0);
    await say(page, "١٠");
    await page.clock.fastForward(1200);
    await expect(optionsOf(page)).toHaveCount(4);
    expect(await questionOn(page)).not.toBe("");
    await expect.poll(async () => roomAboveBar(page, optionsOf(page).last())).toBeGreaterThanOrEqual(0);
  });
}
