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

// why: once everyone has had their turn, what comes next is the next segment and not one more lap.
const isOver = ({ stage }: GameView, { main }: Steps) =>
  hasEnded(stage) || (stage?.kind === "turn" && stage.phase === "done" && main === null);

// why: whoever opened a segment and does not feel like it goes on without looking for the list.
const mayLeave = ({ stage, segment }: GameView) =>
  stage === null ? segment !== "idle" : stage.kind === "turn" && stage.phase === "done";

// what: where an evening was mixed, its next segment is one press away as soon as nothing is being played.
export const withPlan = (steps: Steps, view: GameView): Steps => {
  const next = nextIn(view);
  if (next === undefined || view.stage?.kind === "closing") return steps;
  const others = steps.others ?? [];
  if (isOver(view, steps) || (view.stage === null && view.segment === "idle")) {
    // why: the crowning ends the evening, and there is nothing to skip to after it.
    const skip = next === "closing" ? [] : [skipStep(view, next)];
    const again = steps.main === null ? [] : [steps.main];
    return { ...steps, main: openStep(next), others: [...others, ...again, ...skip] };
  }
  return mayLeave(view) ? { ...steps, others: [...others, openStep(next)] } : steps;
};
