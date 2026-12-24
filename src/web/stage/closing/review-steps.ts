import type { ClosingView } from "#game/index.ts";
import type { Step } from "#web/review/kept-reviews.ts";

// why: the best out of one is no question, and only whoever ran the game knows what was tiring in it.
export const stepsOf = ({ played }: Pick<ClosingView, "played">, isHost: boolean): Step[] => {
  const best: Step[] = played.length > 1 ? ["best"] : [];
  const trouble: Step[] = isHost ? ["trouble"] : [];
  return ["score", ...best, ...trouble, "remark", "done"];
};

export const stepAfter = (steps: Step[], step: Step): Step => steps[steps.indexOf(step) + 1] ?? "done";
