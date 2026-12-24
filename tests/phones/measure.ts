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

// what: how far something ends above the host's bar, and below zero when the bar lies over it.
export const roomAboveBar = async (page: Page, part: Locator) => {
  const [shown, bar] = await Promise.all([part.boundingBox(), page.getByRole("navigation").boundingBox()]);
  if (shown === null || bar === null) throw new Error("nothing to measure");
  return bar.y - shown.y - shown.height;
};
