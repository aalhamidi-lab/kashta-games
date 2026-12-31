import { isHereNow, missTurn } from "#game/excused.ts";
import { isLapPart, spendTurn } from "#game/lap.ts";
import { personOn } from "#game/people.ts";
import { goOnWithoutSpeaker } from "#game/taboo.ts";
import { goOnWithoutTeller } from "#game/tale.ts";
import { callAfter } from "#game/talk.ts";
import type { Actor, Context, Game, LapPart, Outcome } from "#game/types.ts";
import { callAnother } from "#game/why.ts";

interface Called {
  person: string;
  part: LapPart;
  // what: calls the next one, once this one is done with.
  goOn: (after: Game, context: Context) => Outcome;
}

const calledNow = (game: Game): Called | null => {
  const { stage } = game;
  if (stage?.kind === "turn") {
    const { deck: part, speaker: person, phase, round } = stage;
    if (phase !== "ready" || !isLapPart(part)) return null;
    const call = round === null ? callAfter : callAnother;
    return { person, part, goOn: (after, context) => call(game, stage, after, context) };
  }
  if (stage?.kind === "taboo" && stage.step === "ready") {
    return { person: stage.speaker, part: "describe", goOn: (after, now) => goOnWithoutSpeaker(after, stage, now) };
  }
  return stage?.kind === "tale" && stage.step === "ready"
    ? { person: stage.teller, part: "tale", goOn: (after, now) => goOnWithoutTeller(after, stage, now) }
    : null;
};

// why: the press names whoever it is about, because somebody else may have been called while it was on its way.
interface Skipped {
  stage: string;
  person: string;
}

const calledFor = (game: Game, { stage, person }: Skipped) => {
  const called = calledNow(game);
  return game.stage?.id === stage && called?.person === person ? called : null;
};

// why: a host who gives up the turn of somebody else would settle the points without them, so only its owner can.
export const decline = (game: Game, { device }: Actor, skipped: Skipped, context: Context): Outcome => {
  const called = calledFor(game, skipped);
  if (called === null) return "movedOn";
  const { person, part, goOn } = called;
  return personOn(game, device)?.id === person ? goOn(spendTurn(game, part, person), context) : "notYourTurn";
};

// what: the host says that whoever is called is not here.
export const miss = (game: Game, skipped: Skipped, context: Context): Outcome => {
  const called = calledFor(game, skipped);
  if (called === null) return "movedOn";
  const { person, part, goOn } = called;
  return isHereNow(game, person, context) ? "phoneIsHere" : goOn(missTurn(game, part, person), context);
};
