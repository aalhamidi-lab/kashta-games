import { expect, type Page } from "@playwright/test";

import { dock, pressAndConfirm } from "./game.ts";

interface Line {
  from: number;
  to: number;
  size: number;
}

export const lettersOn = (page: Page) => page.getByRole("img", { name: "شبكة الحروف" });

// what: where the words lie, read off the letters that the phone shows.
export const linesOn = async (page: Page): Promise<Line[]> => {
  await lettersOn(page).waitFor();
  const letters = await lettersOn(page).locator("span").allInnerTexts();
  const words = await page.getByRole("list", { name: "الكلمات المخفية" }).getByRole("listitem").allInnerTexts();
  const size = Math.sqrt(letters.length);
  const steps = [1, size, size + 1, size - 1];
  const reads = (word: string, from: number, step: number) => {
    const isWhole = Array.from(word).every((letter, along) => letters[from + along * step] === letter);
    const last = (from % size) + (word.length - 1) * (step === size - 1 ? -1 : step % size);
    return isWhole && last >= 0 && last < size;
  };
  return words.flatMap(text => {
    const word = text.trim();
    const lines = letters.flatMap((_, from) =>
      steps.filter(step => reads(word, from, step)).map(step => ({ from, to: from + (word.length - 1) * step, size }))
    );
    return lines.slice(0, 1);
  });
};

const middleOf = async (page: Page, cell: number, size: number) => {
  const box = await lettersOn(page).boundingBox();
  if (box === null) throw new Error("no letters on this phone");
  const side = box.width / size;
  // why: the first letter of a row is its rightmost one.
  return {
    x: box.x + box.width - ((cell % size) + 0.5) * side,
    y: box.y + (Math.floor(cell / size) + 0.5) * side,
  };
};

const endsOf = async (page: Page, line: Line | undefined) => {
  if (line === undefined) throw new Error("no word lies there");
  return [await middleOf(page, line.from, line.size), await middleOf(page, line.to, line.size)] as const;
};

export const drawLine = async (page: Page, line: Line | undefined) => {
  const [from, to] = await endsOf(page, line);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
};

export const tapEnds = async (page: Page, line: Line | undefined) => {
  const [from, to] = await endsOf(page, line);
  await page.touchscreen.tap(from.x, from.y);
  await page.touchscreen.tap(to.x, to.y);
};

export const revealLetters = async (host: Page) => {
  await pressAndConfirm(dock(host).getByRole("button", { name: "اكشف الكلمات" }));
  await expect(host.getByRole("status").filter({ hasText: /لقيت/ })).toBeVisible();
  // why: two presses in the bar that follow at once count as one.
  await host.waitForTimeout(600);
};
