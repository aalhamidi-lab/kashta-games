import type { ClosingView } from "#game/index.ts";

import { between, oneOf, type Move } from "./party.ts";

export const reviewMoves = ({ id, played, mine }: ClosingView): Move[] => {
  if (mine !== null) return [];
  const best = played[oneOf(played.length)] ?? null;
  const score = 6 + oneOf(5);
  return [{ after: between(2000, 6000), command: () => ({ type: "review", evening: id, score, best }) }];
};
