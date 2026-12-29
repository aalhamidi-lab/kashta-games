import type { BluffView, BombView, GameView, OutsiderView } from "#game/index.ts";
import type { Cue } from "#web/sound/effects.ts";
import { isOnOnePhone } from "#web/table/one-phone.ts";
import { isPartyView, type PartyView } from "#web/table/party-view.ts";

const outsiderTurn = ({ id, step, turn, pair, order, voted }: OutsiderView, me: string) => {
  if (step === "voting") return order.includes(me) && !voted.includes(me) ? `${id} voting` : null;
  return turn !== null && [turn.from, turn.to].includes(me) ? `${id} ${pair}` : null;
};

const bluffTurn = ({ id, step, no, order, written, voted }: BluffView, me: string) => {
  const isAsked = (step === "writing" && !written.includes(me)) || (step === "choosing" && !voted.includes(me));
  return isAsked && order.includes(me) ? `${id} ${step} ${no}` : null;
};

export const partyTurn = (stage: PartyView, me: string) => {
  switch (stage.kind) {
    case "outsider":
      return outsiderTurn(stage, me);
    case "taboo":
      return stage.step === "ready" && stage.speaker === me ? `${stage.id} ${stage.no}` : null;
    case "bluff":
      return bluffTurn(stage, me);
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
    case "bluff":
      return {
        of: `${stage.id} ${stage.step} ${stage.no}`,
        people: stage.step === "writing" ? stage.written : stage.voted,
      };
    case "taboo":
    case "bomb":
      return { of: "", people: [] };
  }
};

const bombCue = (before: BombView, after: BombView, view: GameView, isSpeaker: boolean): Cue | null => {
  if (after.step === "boom" && before.step === "burning") return "boom";
  const isPassed = after.step === "burning" && (after.holder !== before.holder || before.step !== "burning");
  if (!isPassed) return null;
  if (after.isHolding && !isOnOnePhone(view)) return "hot";
  return isSpeaker ? "toss" : null;
};

export const partyCue = (before: GameView, after: GameView, isSpeaker: boolean): Cue | null => {
  const [first, next] = [before.stage, after.stage];
  if (!isPartyView(first) || !isPartyView(next) || first.id !== next.id) return null;
  if (first.kind === "bomb" && next.kind === "bomb") return bombCue(first, next, after, isSpeaker);
  const isOut = next.step !== first.step && (next.step === "shown" || next.step === "guessing");
  return isOut ? "drum" : null;
};
