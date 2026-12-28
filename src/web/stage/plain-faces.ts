import type { AskView, StageView } from "#game/index.ts";
import { quotesVerse } from "#web/copy/mushaf.ts";

const HOLY_NAME = /[ﷺ﷽]|عليه السلام|رضي الله|القرآن|النبي/;
const HOLY_CATEGORIES = new Set(["القرآن الكريم", "السيرة والصحابة", "فقه وعبادات"]);

// why: no funny faces stand beside a verse or a prophet, so there people are shown by the first letter of their name.
export const isWithoutFaces = (ask: AskView) => {
  if (ask.kind === "clue") return true;
  if (ask.kind !== "choice" && ask.kind !== "sure") return false;
  if (HOLY_CATEGORIES.has(ask.category)) return true;
  return [ask.text, ...ask.options].some(text => quotesVerse(text) || HOLY_NAME.test(text));
};

export const hidesFaces = (stage: StageView | null) => stage?.kind === "round" && isWithoutFaces(stage.ask);
