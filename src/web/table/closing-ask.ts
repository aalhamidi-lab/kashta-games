import type { GameView } from "#game/index.ts";

const MARKS_MS = 300;

// what: the question that is closing now, and how long after that this phone has sent all it had for it.
export const closingAsk = ({ stage }: GameView) => {
  if (stage?.kind !== "round" || !stage.ask.isClosing) return null;
  const { id, kind } = stage.ask;
  // why: pictures that were marked but not sent go out by themselves once the time is up.
  return { id, sentAfter: kind === "recall" ? MARKS_MS : 0 };
};
