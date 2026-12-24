import { expect, test, type Page } from "@playwright/test";

import { choose, optionsOf, press } from "./game.ts";
import { openOwnLine } from "./own-line.ts";

const addPeople = async (page: Page, names: string[]) => {
  const [name, ...rest] = names;
  if (name === undefined) return;
  await page.getByRole("textbox", { name: "اسم اللاعب" }).fill(name);
  await page.getByRole("button", { name: "ضيفه" }).click();
  await addPeople(page, rest);
};

test("one phone runs the whole game", async ({ page }) => {
  await page.goto("/solo");
  await addPeople(page, ["خالد", "منيرة"]);
  await choose(page, "المسابقة");
  await press(page, /ابدأ/);
  await expect(optionsOf(page)).toHaveCount(4);
  await page.getByRole("button", { name: "منيرة" }).click();
  await press(page, "اكشف الجواب");
  await page.reload();
  await page.getByRole("button", { name: "النقاط" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "منيرة" })).toContainText("١٠");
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
