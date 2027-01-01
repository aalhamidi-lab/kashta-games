import type { BluffView, BombView, DialView, FunnyView, GameView, OutsiderView, TaleView } from "#game/index.ts";
import type { Cue } from "#web/sound/effects.ts";
import { isPartyView, type PartyView } from "#web/table/party-view.ts";

const outsiderTurn = ({ id, step, turn, pair, order, voted }: OutsiderView, me: string) => {
  if (step === "voting") return order.includes(me) && !voted.includes(me) ? `${id} voting` : null;
  return turn !== null && [turn.from, turn.to].includes(me) ? `${id} ${pair}` : null;
};

const bluffTurn = ({ id, step, no, order, written, voted }: BluffView | FunnyView, me: string) => {
  const isAsked = (step === "writing" && !written.includes(me)) || (step === "choosing" && !voted.includes(me));
  return isAsked && order.includes(me) ? `${id} ${step} ${no}` : null;
};

const taleTurn = ({ id, step, no, teller, voted }: TaleView, me: string) => {
  const isAsked = teller === me ? step === "ready" : step === "voting" && !voted.includes(me);
  return isAsked ? `${id} ${step} ${no}` : null;
};

const dialTurn = ({ id, step, no, giver, order, aimed }: DialView, me: string) => {
  const isAsked = giver === me ? step === "ready" : step === "aiming" && order.includes(me) && !aimed.includes(me);
  return isAsked ? `${id} ${step} ${no}` : null;
};

export const partyTurn = (stage: PartyView, me: string) => {
  switch (stage.kind) {
    case "outsider":
      return outsiderTurn(stage, me);
    case "taboo":
      return stage.step === "ready" && stage.speaker === me ? `${stage.id} ${stage.no}` : null;
    case "bluff":
    case "funny":
      return bluffTurn(stage, me);
    case "tale":
      return taleTurn(stage, me);
    case "sketch":
      return stage.step === "ready" && stage.artist === me ? `${stage.id} ${stage.no}` : null;
    case "dial":
      return dialTurn(stage, me);
    // why: a bomb in the hand has an alarm of its own.
    case "bomb":
      return null;
  }
};

// what: who has done their part by now, in secret from the others.
export const partyDone = (stage: PartyView) => {
  switch (stage.kind) {
    case "outsider":
      return { of: `${stage.id} ${stage.step}`, people: stage.step === "voting" ? stage.voted : stage.seen };
    case "tale":
      return { of: `${stage.id} ${stage.step} ${stage.no}`, people: stage.step === "voting" ? stage.voted : [] };
    case "bluff":
    case "funny":
      return {
        of: `${stage.id} ${stage.step} ${stage.no}`,
        people: stage.step === "writing" ? stage.written : stage.voted,
      };
    case "sketch":
      return { of: `${stage.id} ${stage.no}`, people: stage.found };
    case "dial":
      return { of: `${stage.id} ${stage.no}`, people: stage.aimed };
    case "taboo":
    case "bomb":
      return { of: "", people: [] };
  }
};

const bombCue = (before: BombView, after: BombView, view: GameView, isSpeaker: boolean): Cue | null => {
  if (after.step === "boom" && before.step === "burning") return "boom";
  const isPassed = after.step === "burning" && (after.holder !== before.holder || before.step !== "burning");
  if (!isPassed) return null;
  if (after.isHolding && !view.isOnePhone) return "hot";
  return isSpeaker ? "toss" : null;
};

export const partyCue = (before: GameView, after: GameView, isSpeaker: boolean): Cue | null => {
  const [first, next] = [before.stage, after.stage];
  if (!isPartyView(first) || !isPartyView(next) || first.id !== next.id) return null;
  if (first.kind === "bomb" && next.kind === "bomb") return bombCue(first, next, after, isSpeaker);
  const isOut = next.step !== first.step && (next.step === "shown" || next.step === "guessing");
  return isOut ? "drum" : null;
};
