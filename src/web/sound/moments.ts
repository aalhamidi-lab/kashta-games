import type { GameView, OutsiderView, TurnView } from "#game/index.ts";
import type { Cue } from "#web/sound/effects.ts";
import { callFor, playerOf } from "#web/stage/turn/turn-call.ts";
import { isOnOnePhone } from "#web/table/one-phone.ts";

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

const talkTurn = ({ id, phase, speaker, raters, myRating }: TurnView, me: string) => {
  if (phase === "rating") return raters.includes(me) && myRating === null ? `${id} rating` : null;
  return phase === "ready" && speaker === me ? id : null;
};

const outsiderTurn = ({ id, step, turn, pair, order, voted }: OutsiderView, me: string) => {
  if (step === "voting") return order.includes(me) && !voted.includes(me) ? `${id} voting` : null;
  return turn !== null && [turn.from, turn.to].includes(me) ? `${id} ${pair}` : null;
};

// what: names what waits for whoever holds this phone, or nothing when it waits for somebody else.
const turnHere = (view: GameView) => {
  const { stage, me } = view;
  if (stage?.kind === "round") return askTurn(view);
  if (stage === null || me === null) return null;
  if (stage.kind === "turn") return talkTurn(stage, me);
  if (stage.kind === "outsider") return outsiderTurn(stage, me);
  return stage.kind === "taboo" && stage.step === "ready" && stage.speaker === me ? `${stage.id} ${stage.no}` : null;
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

const cardOn = ({ stage }: GameView) => (stage?.kind === "turn" ? `${stage.id} ${JSON.stringify(stage.topic)}` : null);

const cluesOn = ({ stage }: GameView) =>
  stage?.kind === "round" && stage.ask.kind === "clue" && !stage.ask.isRevealed
    ? { of: stage.ask.id, count: stage.ask.clues.length }
    : { of: "", count: 0 };

const isTurnedOver = (before: GameView, after: GameView) => {
  if (cardOn(after) !== null && cardOn(after) !== cardOn(before)) return true;
  const [first, next] = [cluesOn(before), cluesOn(after)];
  return first.of === next.of && next.count > first.count;
};

const cueForAll = (before: GameView, after: GameView): Cue | null => {
  const turn = turnHere(after);
  if (turn !== null && turn !== turnHere(before)) return "knock";
  if (after.segment !== before.segment && after.segment !== "idle") return "page";
  if (isTurnedOver(before, after)) return "flip";
  return before.me === null && after.me !== null ? "arrive" : null;
};

const cueForRoom = (before: GameView, after: GameView): Cue | null => {
  if (after.stage === null && atTable(after) > atTable(before)) return "arrive";
  // why: around one phone everyone sees who has just answered.
  return !isOnOnePhone(after) && hasMoreAnswers(before, after) ? "drop" : null;
};

// what: the sound of what has just changed at the table, or nothing. One device alone speaks for the whole room.
export const cueBetween = (before: GameView, after: GameView, isSpeaker: boolean): Cue | null =>
  cueForAll(before, after) ?? (isSpeaker ? cueForRoom(before, after) : null);
