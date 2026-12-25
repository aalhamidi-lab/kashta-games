import { expect, type Page } from "@playwright/test";

import { addPeople, bank, choose, openGame, optionsOf, press } from "./game.ts";
import { roomAboveBar } from "./measure.ts";
import { test } from "./phone-test.ts";

const SIZES = [
  { name: "the smallest phone", width: 320, height: 568 },
  { name: "a small phone in a browser", width: 375, height: 553 },
  { name: "the smallest phone on its side", width: 568, height: 320 },
];

const mazeOn = (page: Page) => page.getByRole("img", { name: "المتاهة" });

// why: there is always a wall below the start, and a finger that went there first has to lead the lizard after that.
const WAYS = [
  { x: 0, y: 30 },
  { x: 30, y: 0 },
  { x: -30, y: 0 },
  { x: 0, y: -30 },
];

// what: how far each word lies from the cell of the maze that the lizard has to stand on to reach it.
const wordsOffTheirCells = async (page: Page) =>
  mazeOn(page).evaluate(board => {
    const parts = [...board.children];
    const cells = parts.filter(part => part.getAttribute("style") === null);
    const size = Math.sqrt(cells.length);
    const words = parts.filter(part => part.textContent !== "");
    return words.map(word => {
      const { style } = word as HTMLElement;
      const place = Number(style.getPropertyValue("--row")) * size + Number(style.getPropertyValue("--column"));
      const [at, cell] = [word.getBoundingClientRect(), cells[place]?.getBoundingClientRect()];
      return cell === undefined ? Infinity : Math.round(Math.abs(at.x + at.width / 2 - cell.x - cell.width / 2));
    });
  });

const middleOf = async (page: Page) => {
  const box = await mazeOn(page).boundingBox();
  if (box === null) throw new Error("no maze on this phone");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

// why: every maze is another, and the lizard may have a wall on any side of it.
const expectLed = async (page: Page) => {
  const lizard = mazeOn(page).locator("> :last-child");
  const start = await lizard.getAttribute("style");
  const middle = await middleOf(page);
  const ways = [...WAYS];
  await expect(async () => {
    const way = ways.shift() ?? { x: 30, y: 0 };
    ways.push(way);
    await page.mouse.up();
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x + way.x, middle.y + way.y, { steps: 3 });
    // why: the finger is still down, so the lizard follows it and does not wait for it to lift.
    await expect(lizard).not.toHaveAttribute("style", start ?? "", { timeout: 700 });
  }).toPass();
};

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

for (const { name, width, height } of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });

    test("shows the whole maze over the host's bar, and a finger leads the lizard", async ({ page }) => {
      await page.goto("/solo");
      await addPeople(page, ["خالد", "منيرة"]);
      await choose(page, "ضب الأمثال");
      await press(page, /ابدأ/);
      await expect(mazeOn(page)).toBeInViewport({ ratio: 1 });
      await expect.poll(async () => roomAboveBar(page, mazeOn(page))).toBeGreaterThanOrEqual(0);
      const off = await wordsOffTheirCells(page);
      expect(off, "a wall that is drawn elsewhere would let the lizard through").toHaveLength(4);
      expect(Math.max(...off)).toBeLessThanOrEqual(1);
      await expectLed(page);
      await page.mouse.up();
      await press(page, "اكشف الجواب");
      const names = page.getByRole("status").getByRole("button", { name: "خالد" });
      await expect.poll(async () => roomAboveBar(page, names)).toBeGreaterThanOrEqual(0);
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
