import type { DialView, GameView, SketchView } from "#game/index.ts";
import { againSteps } from "#web/host/again-steps.ts";
import { skipSteps } from "#web/host/skip-steps.ts";
import type { Step, Steps } from "#web/host/step.ts";

// why: whoever has the turn starts it on their own phone, so until then the host can only call somebody else.
const readySteps = (stage: SketchView | DialView, person: string, label: string, stop: Step): Steps => {
  const { id: game, no, next, mayMiss } = stage;
  const change: Step = { label, command: { type: "passSpeaker", game, no } };
  return { main: null, others: skipSteps(change, { stage: game, person, mayMiss, isLast: next === null }), stop };
};

export const sketchSteps = (stage: SketchView, view: GameView): Steps => {
  const { id: game, step, no, next, artist } = stage;
  const stop: Step = { label: "أوقف", command: { type: "stopRound", round: game } };
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "ready":
      return readySteps(stage, artist, "غيّر الرسام", stop);
    case "drawing":
      return { main: { label: "اكشف الكلمة", command: push, isAsked: true }, stop };
    case "shown":
      return { main: { label: next === null ? "النتائج" : "الرسمة الجاية", command: push }, stop };
    case "over":
      return againSteps(view, "جولة ثانية", { type: "startRound" });
  }
};

export const dialSteps = (stage: DialView, view: GameView): Steps => {
  const { id: game, step, no, next, giver } = stage;
  const stop: Step = { label: "أوقف", command: { type: "stopRound", round: game } };
  const push = { type: "push", game, step: `${step}${no}` } as const;
  switch (step) {
    case "ready":
      return readySteps(stage, giver, "غيّر صاحب الكلمة", stop);
    case "hinting":
      return { main: null, stop };
    case "aiming":
      return { main: { label: "اكشف النجمة", command: push, isAsked: true }, stop };
    case "shown":
      return { main: { label: next === null ? "النتائج" : "اللي بعده", command: push }, stop };
    case "over":
      return againSteps(view, "جولة ثانية", { type: "startRound" });
  }
};
