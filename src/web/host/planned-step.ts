import type { GameView } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import type { Step, Steps } from "#web/host/step.ts";
import { hasEnded } from "#web/table/has-ended.ts";

const nextStep = ({ plan, removed }: GameView): Step | null => {
  const next = plan.rest.find(segment => !removed.includes(segment));
  if (next === undefined) return null;
  return { label: `الجاي: ${SEGMENT_NAME[next]}`, command: { type: "segment", segment: next } };
};

// what: where an evening was mixed, its next segment is one press away as soon as nothing is being played.
export const withPlan = (steps: Steps, view: GameView): Steps => {
  const { stage, segment } = view;
  const next = nextStep(view);
  if (next === null || stage?.kind === "closing") return steps;
  if (stage?.kind === "turn" && stage.phase === "done") return { ...steps, others: [...(steps.others ?? []), next] };
  const isBetween = stage === null ? segment === "idle" : hasEnded(stage);
  if (!isBetween) return steps;
  return { ...steps, main: next, others: steps.main === null ? [] : [steps.main] };
};
