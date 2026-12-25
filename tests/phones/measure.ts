import type { Locator, Page } from "@playwright/test";

// what: the words that this part of the page breaks in the middle, so that they start on one line and end on another.
export const brokenWords = async (part: Locator) =>
  part.evaluate(root => {
    const broken: string[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const { currentNode } = walker;
      for (const { 0: word, index } of (currentNode.textContent ?? "").matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(currentNode, index);
        range.setEnd(currentNode, index + word.length);
        const [first, ...rest] = range.getClientRects();
        if (first !== undefined && rest.some(({ top }) => top - first.top > first.height / 2)) broken.push(word);
      }
    }
    return broken;
  });

// what: how far something ends above what rises over the page, and below zero when that lies over it.
export const roomAbove = async (cover: Locator, part: Locator) => {
  const [shown, over] = await Promise.all([part.boundingBox(), cover.boundingBox()]);
  if (shown === null || over === null) throw new Error("nothing to measure");
  return over.y - shown.y - shown.height;
};

// why: a Mac at GitHub leaves nothing but its log to look at, so the answer says where the page stood as well.
export const sightOf = async (part: Locator, cover: Locator) => {
  const room = await roomAbove(cover, part);
  if (room >= 0) return "in sight";
  const place = await part.page().evaluate(() => {
    const { scrollHeight, style } = document.documentElement;
    return `the page is ${scrollY} down of ${scrollHeight - innerHeight}, with ${style.cssText}`;
  });
  return `${-room} pixels are covered, ${place}`;
};

export const roomAboveBar = async (page: Page, part: Locator) => roomAbove(page.getByRole("navigation"), part);

export const contrastsOf = async (buttons: Locator) =>
  buttons.evaluateAll(all => {
    const lightness = (color: string) => {
      const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(part => {
        const share = Number(part) / 255;
        return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
      });
      return red * 0.2126 + green * 0.7152 + blue * 0.0722;
    };
    return all.map(button => {
      const { color, backgroundColor } = getComputedStyle(button);
      const [dark = 0, light = 0] = [lightness(color), lightness(backgroundColor)].sort((a, b) => a - b);
      return { name: button.textContent, contrast: (light + 0.05) / (dark + 0.05) };
    });
  });
