import type { ClosingView, Segment } from "#game/index.ts";
import type { Step } from "#web/review/kept-reviews.ts";

// why: nobody is asked to call the verses of the Quran what they liked least.
export const maybeLeast = (played: Segment[], best: Segment | null) =>
  played.filter(segment => segment !== "verse" && segment !== best);

// why: the best out of one is no question, nor is the least once one out of two is the best.
export const stepsOf = ({ played }: Pick<ClosingView, "played">, isHost: boolean): Step[] => {
  const best: Step[] = played.length > 1 ? ["best"] : [];
  const least: Step[] = maybeLeast(played, null).length > 2 ? ["least"] : [];
  const trouble: Step[] = isHost ? ["trouble"] : [];
  return ["score", ...best, ...least, ...trouble, "remark", "done"];
};

export const stepAfter = (steps: Step[], step: Step): Step => steps[steps.indexOf(step) + 1] ?? "done";
