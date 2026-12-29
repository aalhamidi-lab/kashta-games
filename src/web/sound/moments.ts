import type { GameView } from "#game/index.ts";
import type { Cue } from "#web/sound/effects.ts";
import { callFor, playerOf } from "#web/stage/turn/turn-call.ts";

const atTable = ({ people }: GameView) => people.filter(({ isGone }) => !isGone).length;

const askTurn = (view: GameView) => {
  if (view.stage?.kind !== "round" || view.stage.isOver) return null;
  const { ask } = view.stage;
  if (ask.isRevealed || ask.isClosing) return null;
  const player = ask.kind === "dish" ? ask.cook : playerOf(ask);
  const call = callFor(ask, view);
  if (call === null || (player !== view.me && !call.isPassedOn)) return null;
  return `${ask.id} ${player ?? ""} ${ask.kind === "dish" ? ask.turnAt : ""}`;
};

// what: names the turn that waits for whoever holds this phone, or nothing when it waits for somebody else.
const turnHere = (view: GameView) => {
  const { stage, me } = view;
  switch (stage?.kind) {
    case "turn":
      return stage.phase === "ready" && stage.speaker === me ? stage.id : null;
    case "outsider":
      return stage.turn !== null && stage.turn.from === me ? `${stage.id} ${stage.pair}` : null;
    case "taboo":
      return stage.step === "ready" && stage.speaker === me ? `${stage.id} ${stage.no}` : null;
    default:
      return askTurn(view);
  }
};

const others = (people: string[], { me }: GameView) => people.filter(person => person !== me).length;

const answers = (view: GameView) => {
  const { stage } = view;
  if (stage?.kind === "outsider") {
    return { of: `${stage.id} ${stage.step}`, count: others(stage.step === "voting" ? stage.voted : stage.seen, view) };
  }
  if (stage?.kind === "turn") return { of: `${stage.id} rating`, count: others(stage.rated, view) };
  // why: the hands that go up in "same" have a sound of their own on the television.
  if (stage?.kind !== "round" || stage.ask.kind === "same") return { of: "", count: 0 };
  return { of: stage.ask.id, count: others(stage.ask.done, view) };
};

const hasMoreAnswers = (before: GameView, after: GameView) => {
  const [first, next] = [answers(before), answers(after)];
  return first.of === next.of && next.count > first.count;
};

// what: the sound of what has just changed at the table, or nothing. One device alone speaks for the whole room.
export const cueBetween = (before: GameView, after: GameView, isSpeaker: boolean): Cue | null => {
  const turn = turnHere(after);
  if (turn !== null && turn !== turnHere(before)) return "knock";
  if (after.segment !== before.segment && after.segment !== "idle") return "page";
  if (before.me === null && after.me !== null) return "arrive";
  if (!isSpeaker) return null;
  if (after.stage === null && atTable(after) > atTable(before)) return "arrive";
  return hasMoreAnswers(before, after) ? "drop" : null;
};
