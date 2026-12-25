import type { RecallView } from "#game/index.ts";

export type Look = "chosen" | "right" | "wrong" | "missed" | null;

// why: once the answer is out each option says what it was for me: got right, got wrong, or shown and missed.
const answerLook = ({ seen, mine }: RecallView, option: number): Look => {
  const isSeen = seen?.includes(option) ?? false;
  const isMine = mine?.includes(option) ?? false;
  if (isSeen) return isMine ? "right" : "missed";
  return isMine ? "wrong" : null;
};

export const lookOf = (ask: RecallView, marked: number[] | null, option: number): Look => {
  if (marked === null) return answerLook(ask, option);
  return marked.includes(option) ? "chosen" : null;
};
