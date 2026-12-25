import { expect, type Page } from "@playwright/test";

import { test } from "./phone-test.ts";

const FONT = '80px/240px "KFGQPC Hafs"';

const showBox = (page: Page) =>
  page.evaluate(async font => {
    const box = Object.assign(document.createElement("p"), { id: "letters" });
    const place = { position: "fixed", inset: "0 auto auto 0", width: "240px", margin: "0", zIndex: "9" };
    Object.assign(box.style, place, { background: "#fff", color: "#000", font, textAlign: "center" });
    document.body.append(box);
    await document.fonts.load(font, "ل");
  }, FONT);

// why: an engine can place the marks well on a canvas and still lose them on the page, so this looks at the page.
const inkHeight = async (page: Page, letters: string) => {
  const box = page.locator("#letters");
  await box.evaluate((element, text) => {
    element.textContent = text;
  }, letters);
  return page.evaluate(
    async bytes => {
      const picture = await createImageBitmap(new Blob([Uint8Array.from(bytes)], { type: "image/png" }));
      const { width, height } = picture;
      const pen = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
      if (pen === null) throw new Error("no canvas here");
      pen.drawImage(picture, 0, 0);
      const { data } = pen.getImageData(0, 0, width, height);
      const rowOf = (place: number) => Math.floor(place / 4 / width);
      const isInk = (value: number) => value < 128;
      return (rowOf(data.findLastIndex(isInk)) - rowOf(data.findIndex(isInk))) / height;
    },
    [...(await box.screenshot())]
  );
};

test("the marks of a verse stand above their letters", async ({ page }) => {
  await page.goto("/");
  await showBox(page);
  const bare = await inkHeight(page, "ل");
  expect(bare).toBeGreaterThan(0);
  expect(await inkHeight(page, "لَ")).toBeGreaterThan(bare + 0.05);
});

test("the font of the Mushaf is there before the first verse, which would move the options when it came", async ({
  page,
}) => {
  await page.goto("/solo");
  await expect.poll(() => page.evaluate(() => document.fonts.check('20px "KFGQPC Hafs"', "ٱ"))).toBe(true);
});
