import type { AskView, StageView } from "#game/index.ts";
import { quotesVerse } from "#web/copy/mushaf.ts";

// why: no funny faces stand beside a verse or a prophet, so there people are shown by the first letter of their name.
export const isWithoutFaces = (ask: AskView) => {
  if (ask.kind === "clue") return true;
  if (ask.kind !== "choice" && ask.kind !== "sure") return false;
  return [ask.text, ...ask.options].some(quotesVerse);
};

export const hidesFaces = (stage: StageView | null) => stage?.kind === "round" && isWithoutFaces(stage.ask);
