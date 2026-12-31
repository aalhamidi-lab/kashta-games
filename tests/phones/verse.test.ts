import { expect, type Page } from "@playwright/test";

import { answersOn, choose, openGame, optionsOf, press } from "./game.ts";
import { sightOf } from "./measure.ts";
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

const PLACE = /[٠-٩]|وسور ثانية/;

test("every ending says at the end which surah it is from, and the card hides none of them", async ({ browser }) => {
  const { host: phone } = await openGame(browser, ["سعد"]);
  await choose(phone, "أكمل الآية");
  await press(phone, /ابدأ/);
  await expect(optionsOf(phone).first()).toBeEnabled();
  expect((await optionsOf(phone).allInnerTexts()).filter(text => PLACE.test(text))).toEqual([]);
  await (await answersOn(phone)).wrong.click();
  const card = phone.getByRole("status").filter({ hasText: "ما صابت" });
  await expect(card).toBeVisible();
  // why: this answer stays twice as long, and a clock that counts less than that seems to have stopped.
  await expect(phone.getByText(/^(١٢|١١)$/)).toBeVisible();
  await Promise.all([0, 1, 2, 3].map(place => expect(optionsOf(phone).nth(place)).toHaveText(PLACE)));
  await phone.setViewportSize({ width: 320, height: 568 });
  await expect.poll(() => sightOf(optionsOf(phone).last(), card)).toBe("in sight");
  await phone.setViewportSize({ width: 568, height: 320 });
  await expect.poll(() => sightOf(optionsOf(phone).last(), card)).toBe("in sight");
});
