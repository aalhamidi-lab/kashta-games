import { bluffWake, startBluff, stepBluff, stopBluff } from "#game/bluff.ts";
import { bombWake, startBomb, stepBomb, stopBomb } from "#game/bomb.ts";
import { outsiderWake, startOutsider, stepOutsider } from "#game/outsider.ts";
import type { PartyKind, PartyStage } from "#game/party-types.ts";
import { startTaboo, stepTaboo, stopTaboo, tabooWake } from "#game/taboo.ts";
import type { Context, Game, Outcome } from "#game/types.ts";

const KINDS: Record<PartyKind, true> = { outsider: true, taboo: true, bomb: true, bluff: true };

export const isPartyStage = <T extends { kind: string }>(stage: T | null): stage is T & { kind: PartyKind } =>
  stage !== null && stage.kind in KINDS;

export const isPartyOver = ({ step }: { step: PartyStage["step"] }) => step === "done" || step === "over";

export const startParty = (game: Game, kind: PartyKind, context: Context): Outcome => {
  switch (kind) {
    case "outsider":
      return startOutsider(game, context);
    case "taboo":
      return startTaboo(game, context);
    case "bomb":
      return startBomb(game, context);
    case "bluff":
      return startBluff(game, context);
  }
};

export const stopParty = (game: Game, stage: PartyStage): Game => {
  switch (stage.kind) {
    case "outsider":
      return { ...game, stage: null };
    case "taboo":
      return stopTaboo(game, stage);
    case "bomb":
      return stopBomb(game, stage);
    case "bluff":
      return stopBluff(game, stage);
  }
};

export const stepParty = (game: Game, stage: PartyStage, context: Context): Game => {
  switch (stage.kind) {
    case "outsider":
      return stepOutsider(game, stage, context);
    case "taboo":
      return stepTaboo(game, stage, context);
    case "bomb":
      return stepBomb(game, stage, context);
    case "bluff":
      return stepBluff(game, stage, context);
  }
};

export const partyWake = (stage: PartyStage) => {
  switch (stage.kind) {
    case "outsider":
      return outsiderWake(stage);
    case "taboo":
      return tabooWake(stage);
    case "bomb":
      return bombWake(stage);
    case "bluff":
      return bluffWake(stage);
  }
};
