import type { GameView, Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import type { Step, Steps } from "#web/host/step.ts";
import { hasEnded } from "#web/table/has-ended.ts";

export const nextIn = ({ plan, removed }: GameView) => plan.rest.find(segment => !removed.includes(segment));

const openStep = (segment: Segment): Step => ({
  label: `الجاي: ${SEGMENT_NAME[segment]}`,
  command: { type: "segment", segment },
});

const skipStep = ({ plan }: GameView, segment: Segment): Step => ({
  label: `تخطّ «${SEGMENT_NAME[segment]}»`,
  command: { type: "plan", rest: plan.rest.filter(one => one !== segment) },
});

// what: where an evening was mixed, its next segment is one press away as soon as nothing is being played.
export const withPlan = (steps: Steps, view: GameView): Steps => {
  const { stage, segment } = view;
  const next = nextIn(view);
  if (next === undefined || stage?.kind === "closing") return steps;
  const others = steps.others ?? [];
  // why: whoever opened a segment and does not feel like it goes on without looking for the list.
  const isOnlyOpen = stage === null && segment !== "idle";
  if (isOnlyOpen || (stage?.kind === "turn" && stage.phase === "done")) {
    return { ...steps, others: [...others, openStep(next)] };
  }
  if (stage !== null && !hasEnded(stage)) return steps;
  // why: the crowning ends the evening, and there is nothing to skip to after it.
  const skip = next === "closing" ? [] : [skipStep(view, next)];
  return { ...steps, main: openStep(next), others: [...(steps.main === null ? [] : [steps.main]), ...skip] };
};
