import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, openGame, optionsOf, press } from "./game.ts";
import { lettersOn, revealLetters } from "./letters.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SIZES = [
  { name: "the smallest phone", width: 320, height: 568 },
  { name: "a small phone in a browser", width: 375, height: 553 },
  { name: "the smallest phone on its side", width: 568, height: 320 },
];

const revealPictures = async (page: Page) => {
  await expect(async () => {
    await page.clock.fastForward(2000);
    await expect(page.getByText("وش الصور اللي شفتها؟")).toBeVisible({ timeout: 300 });
  }).toPass();
  await press(page, "اكشف الجواب");
  await expect(page.getByText("هذي اللي طلعت")).toBeVisible();
  // why: two presses in the bar that follow at once count as one.
  await page.clock.fastForward(1000);
};

// why: the last two squares have as many letters, and only the count of words tells the new one from the one that leaves.
const expectLettersFit = async (page: Page, words: number) => {
  await expect(page.getByRole("list", { name: "الكلمات المخفية" }).getByRole("listitem")).toHaveCount(words);
  await expect(lettersOn(page)).toBeInViewport({ ratio: 1 });
  await expect.poll(async () => roomAboveBar(page, lettersOn(page))).toBeGreaterThanOrEqual(0);
};

for (const { name, width, height } of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    test("shows all the letters over the host's bar, however many words there are", async ({ browser }) => {
      const { host } = await openGame(browser, ["سعد", "نورة"]);
      await host.setViewportSize({ width, height });
      await choose(host, "وين الكلمة؟");
      await press(host, /ابدأ/);
      await expectLettersFit(host, 5);
      await revealLetters(host);
      await press(host, "التالي");
      await expectLettersFit(host, 6);
      await revealLetters(host);
      await press(host, "التالي");
      await expectLettersFit(host, 7);
      await revealLetters(host);
    });

    test("shows all six prophets over the host's bar with every clue out", async ({ browser }) => {
      const { host } = await openGame(browser, ["سعد", "نورة"]);
      await host.setViewportSize({ width, height });
      await choose(host, "من النبي؟");
      await press(host, /ابدأ/);
      const clues = host.getByRole("list", { name: "التلميحات" }).getByRole("listitem");
      const first = (await clues.first().innerText()).trim();
      const prophet = bank.prophets.find(({ clues: [clue] }) => clue === first);
      await expect(clues).toHaveCount(prophet?.clues.length ?? 0, { timeout: 40_000 });
      await expect.poll(async () => roomAboveBar(host, optionsOf(host).last())).toBeGreaterThanOrEqual(0);
    });

    test("keeps the names over the bar when the pictures that had shown are out", async ({ page }) => {
      await page.goto("/solo");
      await addPeople(page, ["خالد", "منيرة"]);
      await page.clock.install();
      await choose(page, "تذكّر");
      await press(page, /ابدأ/);
      await revealPictures(page);
      await press(page, "التالي");
      await revealPictures(page);
      await press(page, "التالي");
      // why: there are more pictures each time.
      await revealPictures(page);
      const khalid = page.getByRole("status").getByRole("button", { name: "خالد" });
      await expect.poll(async () => roomAboveBar(page, khalid)).toBeGreaterThanOrEqual(0);
    });
  });
}
