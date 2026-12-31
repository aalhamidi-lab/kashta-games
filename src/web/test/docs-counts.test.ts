import { expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { VERSE_CATEGORY } from "#content/categories.ts";
import { DECKS } from "#content/edits.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { formOf } from "#web/owner/decks.ts";

import docs from "../../../DOCS.md?raw";

const written = new Map(
  [...docs.matchAll(/^\| (.+?) +\| ([٠-٩٬]+) +\|$/gm)].map(([, name = "", count = ""]) => [
    name.replaceAll("*", ""),
    count,
  ])
);

// why: whoever adds a question would never think of the number in the docs.
it("writes in the docs how many questions the game really has", () => {
  const held = DECKS.map(deck => [formOf(deck).title, arabicNumber(bundledBank[deck].length)]);
  const verses = bundledBank.questions.filter(({ category }) => category === VERSE_CATEGORY).length;
  const total = DECKS.reduce((sum, deck) => sum + bundledBank[deck].length, 0);
  expect(held.filter(([name = "", count]) => written.get(name) !== count)).toEqual([]);
  expect(written.get("منها آيات «أكمل الآية»")).toBe(arabicNumber(verses));
  expect(written.get("المجموع")).toBe(arabicNumber(total));
});
