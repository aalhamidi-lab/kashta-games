import { bluffWake, startBluff, stepBluff, stopBluff } from "#game/bluff.ts";
import { bombWake, startBomb, stepBomb, stopBomb } from "#game/bomb.ts";
import { startDial, stepDial, stopDial } from "#game/dial.ts";
import { startFunny, stepFunny, stopFunny } from "#game/funny.ts";
import { outsiderWake, startOutsider, stepOutsider } from "#game/outsider.ts";
import type { PartyKind, PartyStage } from "#game/party-types.ts";
import { SETTLE_MS } from "#game/rules.ts";
import { startSketch, stepSketch, stopSketch } from "#game/sketch.ts";
import { startTaboo, stepTaboo, stopTaboo, tabooWake } from "#game/taboo.ts";
import { startTale, stepTale, stopTale } from "#game/tale.ts";
import type { Context, Game, Outcome } from "#game/types.ts";

const KINDS: Record<PartyKind, true> = {
  outsider: true,
  taboo: true,
  bomb: true,
  bluff: true,
  funny: true,
  tale: true,
  sketch: true,
  dial: true,
};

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
    case "funny":
      return startFunny(game, context);
    case "tale":
      return startTale(game, context);
    case "sketch":
      return startSketch(game, context);
    case "dial":
      return startDial(game, context);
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
    case "funny":
      return stopFunny(game, stage);
    case "tale":
      return stopTale(game, stage);
    case "sketch":
      return stopSketch(game, stage);
    case "dial":
      return stopDial(game, stage);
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
    case "funny":
      return stepFunny(game, stage, context);
    case "tale":
      return stepTale(game, stage, context);
    case "sketch":
      return stepSketch(game, stage, context);
    case "dial":
      return stepDial(game, stage, context);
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
    case "funny":
    case "tale":
    case "sketch":
    case "dial":
      return stage.endsAt === null ? null : stage.endsAt + SETTLE_MS;
  }
};
