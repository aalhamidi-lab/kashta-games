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
