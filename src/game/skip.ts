import { isHandedAround } from "#game/asks/in-turn.ts";
import { goOnWithoutGiver } from "#game/dial.ts";
import { isHereNow, missTurn } from "#game/excused.ts";
import { isLapPart, lapPartIn, spendTurn } from "#game/lap.ts";
import { atTable, personOn } from "#game/people.ts";
import { dropTurn } from "#game/round.ts";
import { goOnWithoutArtist } from "#game/sketch.ts";
import { goOnWithoutSpeaker } from "#game/taboo.ts";
import { goOnWithoutTeller } from "#game/tale.ts";
import { callAfter } from "#game/talk.ts";
import { withLapFor } from "#game/turns.ts";
import type { Actor, Context, Game, LapPart, Outcome, Round, Turn } from "#game/types.ts";
import { callAnother } from "#game/why.ts";

interface Called {
  person: string;
  part: LapPart;
  // why: whoever is left out before anyone has played has to be left out of a lap, so there it is open already.
  table: Game;
  // what: calls the next one, once this one is done with.
  goOn: (after: Game, context: Context) => Outcome;
}

const calledInRound = (game: Game, round: Round, { now }: Context): Called | null => {
  const { ask, segment } = round;
  const part = lapPartIn(segment);
  const isTooLate = round.isOver || now >= round.ask.opensAt || atTable(game).length < 2;
  if (part === null || isTooLate || !isHandedAround(ask)) return null;
  const goOn = (after: Game, context: Context) => dropTurn(after, round, context);
  return { person: ask.player, part, table: withLapFor(game, round), goOn };
};

const calledInTurn = (game: Game, turn: Turn): Called | null => {
  const { deck: part, speaker: person, phase, round } = turn;
  if (phase !== "ready" || !isLapPart(part)) return null;
  const call = round === null ? callAfter : callAnother;
  return { person, part, table: game, goOn: (after, context) => call(game, turn, after, context) };
};

const calledNow = (game: Game, context: Context): Called | null => {
  const { stage } = game;
  if (stage?.kind === "turn") return calledInTurn(game, stage);
  if (stage?.kind === "round") return calledInRound(game, stage, context);
  if (stage?.kind === "taboo" && stage.step === "ready") {
    return {
      person: stage.speaker,
      part: "describe",
      table: game,
      goOn: (after, now) => goOnWithoutSpeaker(after, stage, now),
    };
  }
  if (stage?.kind === "sketch" && stage.step === "ready") {
    return { person: stage.artist, part: "sketch", table: game, goOn: after => goOnWithoutArtist(after, stage) };
  }
  if (stage?.kind === "dial" && stage.step === "ready") {
    return { person: stage.giver, part: "dial", table: game, goOn: after => goOnWithoutGiver(after, stage) };
  }
  return stage?.kind === "tale" && stage.step === "ready"
    ? { person: stage.teller, part: "tale", table: game, goOn: (after, now) => goOnWithoutTeller(after, stage, now) }
    : null;
};

// why: the press names whoever it is about, because somebody else may have been called while it was on its way.
interface Skipped {
  stage: string;
  person: string;
}

const calledFor = (game: Game, { stage, person }: Skipped, context: Context) => {
  const called = calledNow(game, context);
  return game.stage?.id === stage && called?.person === person ? called : null;
};

// why: a host who gives up the turn of somebody else would settle the points without them, so only its owner can.
export const decline = (game: Game, { device }: Actor, skipped: Skipped, context: Context): Outcome => {
  const called = calledFor(game, skipped, context);
  if (called === null) return "movedOn";
  const { person, part, table, goOn } = called;
  return personOn(game, device)?.id === person ? goOn(spendTurn(table, part, person), context) : "notYourTurn";
};

// what: the host says that whoever is called is not here.
export const miss = (game: Game, skipped: Skipped, context: Context): Outcome => {
  const called = calledFor(game, skipped, context);
  if (called === null) return "movedOn";
  const { person, part, table, goOn } = called;
  return isHereNow(game, person, context) ? "phoneIsHere" : goOn(missTurn(table, part, person), context);
};
