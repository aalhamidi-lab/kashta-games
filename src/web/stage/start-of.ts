import type { AskView } from "#game/index.ts";

// what: when the count to a question ends. People say how sure they are before the question itself is out.
export const startOf = (ask: AskView) => {
  if (ask.kind === "sure") return ask.choosesAt;
  return ask.kind === "recall" ? ask.looksAt : ask.opensAt;
};
