import type { Command, GameView } from "#game/index.ts";
import { isLapOn } from "#web/copy/laps.ts";
import type { Steps } from "#web/host/step.ts";

export const isCutHere = (view: GameView) => view.laps.some(lap => lap.segment === view.segment && !isLapOn(view, lap));

// why: a new lap holds back everyone's points until it ends, so no finger that taps on may open one.
export const againSteps = (view: GameView, label: string, command: Command): Steps =>
  isCutHere(view)
    ? { main: { label, command } }
    : { main: null, others: [{ label, command, isAsked: true, question: "لفّة جديدة للكل؟" }] };
