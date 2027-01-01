import { expect, type Page } from "@playwright/test";

import games from "../../src/game/test/games-of-204.json" with { type: "json" };
import { addPeople, answersOn, choose, optionsOf, press, stopRound } from "./game.ts";
import { brokenWords, roomAbove } from "./measure.ts";
import { openOwnLine } from "./own-line.ts";
import { test } from "./phone-test.ts";

// why: a question may have the same name among its options, so a test looks for it in the card alone.
const cardOn = (page: Page) => page.getByRole("status").filter({ hasText: "مين جاوب صح؟" });

test("one phone runs the whole game", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(4);
  await expect(cardOn(page)).toBeHidden();
  await press(page, "اكشف الجواب");
  await cardOn(page).getByRole("button", { name: "منيرة" }).click();
  await page.reload();
  await page.getByRole("button", { name: "النقاط" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "منيرة" })).toContainText("١٠");
});

test("a game that the last release left on the phone is still there with its points", async ({ page }) => {
  const saved = JSON.stringify({ version: 22, game: games.onePhone.game });
  await page.goto("/");
  await page.evaluate(kept => localStorage.setItem("milh:solo-game", kept), saved);
  await page.goto("/solo");
  await page.getByRole("button", { name: "النقاط" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "ضيف 1" }).first()).toContainText("٢٠");
});

test("eight names to press show at once, below the right answer, on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/solo");
  const names = ["نورة", "أبو عبدالرحمن بن عبدالعزيز", "فهد", "سلطان الصغير", "أم خالد", "سعد", "دانة", "بدر"];
  await addPeople(page, names);
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  const { right } = await answersOn(page);
  await press(page, "اكشف الجواب");
  const card = cardOn(page);
  await Promise.all(names.map(async name => expect(card.getByRole("button", { name })).toBeInViewport({ ratio: 1 })));
  await expect(right).toBeInViewport({ ratio: 1 });
  await expect.poll(async () => roomAbove(card, right)).toBeGreaterThanOrEqual(0);
});

test("a name in the results is never broken inside a word, however narrow the phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/solo");
  await addPeople(page, ["عبدالرحمن", "أبو عبدالرحمن بن عبدالعزيز", "سلطان"]);
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(4);
  await press(page, "اكشف الجواب");
  await cardOn(page).getByRole("button", { name: "عبدالرحمن", exact: true }).click();
  await cardOn(page).getByRole("button", { name: "سلطان" }).click();
  await stopRound(page);
  await expect(page.getByRole("heading", { name: "النتائج" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "سلطان" })).toContainText("+١٠");
  expect(await brokenWords(page.getByRole("main"))).toEqual([]);
});

test("a finger that lands twice on a name gives its points once, and they can be taken back", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(4);
  await press(page, "اكشف الجواب");
  const khalid = cardOn(page).getByRole("button", { name: "خالد" });
  // why: the card rises when it comes, and a press waits until it stands still.
  await khalid.click({ trial: true });
  const top = async () => khalid.evaluate(name => name.getBoundingClientRect().top);
  const place = await top();
  await khalid.dblclick();
  // why: the next name stays under the finger, though an iPhone may still be settling the last part of a pixel.
  expect(Math.abs((await top()) - place)).toBeLessThan(1);
  await page.getByRole("button", { name: "النقاط" }).click();
  const row = page.getByRole("dialog").getByRole("listitem").filter({ hasText: "خالد" });
  await expect(row).toContainText("١٠");
  await page.getByRole("button", { name: "إغلاق" }).click();
  await page.getByRole("button", { name: "تراجع" }).click();
  await page.getByRole("button", { name: "النقاط" }).click();
  await expect(row).toBeVisible();
  await expect(row).not.toContainText("١٠");
});

test("a name that is taken asks for another one", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["نورة", "نورة"]);
  await expect(page.getByText("الاسم «نورة» موجود، اكتب اسم ثاني")).toBeVisible();
});

test("a game saved by an older page does not keep the new one from opening", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("milh:solo-game", JSON.stringify({ version: 1, game: { people: "none" } }));
  });
  await page.goto("/solo");
  await addPeople(page, ["خالد"]);
  await expect(page.getByText("خالد").first()).toBeVisible();
});

test.describe("in the desert", () => {
  test.use({ serviceWorkers: "allow" });

  test("one phone plays without a connection after a single visit", async ({ page }) => {
    const { address, cut } = await openOwnLine();
    await page.goto(address);
    await page.evaluate(async () => {
      const { active } = await navigator.serviceWorker.ready;
      if (active?.state === "activated") return;
      await new Promise(done => active?.addEventListener("statechange", done, { once: true }));
    });
    await cut();
    await page.goto(`${address}/solo`);
    await addPeople(page, ["خالد", "منيرة"]);
    await choose(page, "أكمل الآية");
    await press(page, /ابدأ/);
    await expect(optionsOf(page)).toHaveCount(4);
    const hasMushafFont = await page.evaluate(
      async () => (await document.fonts.load('20px "KFGQPC Hafs"', "ٱ")).length
    );
    expect(hasMushafFont).toBe(1);
  });
});
