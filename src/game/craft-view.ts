import { secretOfDial } from "#game/dial.ts";
import { mayMiss } from "#game/excused.ts";
import { holdsSecret, mustTakeSecret } from "#game/in-hand.ts";
import { playsFor } from "#game/party-rights.ts";
import type { Dial, Sketch, SketchTry } from "#game/party-types.ts";
import { atTable, personOn } from "#game/people.ts";
import { secretOfSketch } from "#game/sketch.ts";
import type { Actor, Context, Game } from "#game/types.ts";

interface TurnHead {
  // why: while the phone of whoever has the turn is not here, a host plays for them.
  isMyTurn: boolean;
  // why: their phone was lost, and a secret waits until this one is handed to them.
  mustHandOver: boolean;
  next: string | null;
  mayMiss: boolean;
}

export interface SketchView
  extends TurnHead, Pick<Sketch, "kind" | "id" | "step" | "no" | "total" | "artist" | "paper" | "endsAt" | "gains"> {
  // why: only whoever draws may read it, and everyone else is still guessing.
  word: string | null;
  isDrawing: boolean;
  isNaming: boolean;
  mayChange: boolean;
  found: string[];
  tries: SketchTry[];
}

export interface DialView
  extends
    TurnHead,
    Pick<Dial, "kind" | "id" | "step" | "no" | "total" | "giver" | "hint" | "order" | "endsAt" | "gains"> {
  from: string;
  to: string;
  // why: it leaves the server only for whoever gives the word, and for everyone at the end.
  target: number | null;
  isGiving: boolean;
  mayChange: boolean;
  aimed: string[];
  // why: a page that loads again finds its own needle where it was left.
  mine: number | null;
  guests: string[];
  aims: Record<string, number>;
}

const nextIn = (game: Game, queue: string[]) =>
  queue.find(id => atTable(game).some(person => person.id === id)) ?? null;

// what: whether this phone is the one that draws on this paper now.
export const mayDraw = (game: Game, actor: Actor, paper: string, context: Context) => {
  const { stage } = game;
  if (stage?.kind !== "sketch" || stage.step !== "drawing" || stage.paper !== paper) return false;
  return holdsSecret(game, secretOfSketch(stage), actor, context);
};

export const sketchView = (game: Game, stage: Sketch, actor: Actor, context: Context): SketchView => {
  const { kind, id, step, no, total, artist, paper, endsAt, gains, card, found, tries, isSwapped, queue } = stage;
  const turn = secretOfSketch(stage);
  const isDrawing = step === "drawing" && holdsSecret(game, turn, actor, context);
  const next = nextIn(game, queue);
  return {
    ...{ kind, id, step, no, total, artist, paper, endsAt, gains, tries },
    word: isDrawing || step === "shown" ? (card?.word ?? null) : null,
    isDrawing,
    isNaming: stage.left !== null,
    mayChange: isDrawing && !isSwapped && Object.keys(found).length === 0,
    found: Object.entries(found)
      .sort(([, a], [, b]) => a - b)
      .map(([person]) => person),
    isMyTurn: playsFor(game, actor, artist, context),
    mustHandOver: mustTakeSecret(game, turn, actor, context),
    next,
    mayMiss: mayMiss(game, artist, next === null, context),
  };
};

export const dialView = (game: Game, stage: Dial, actor: Actor, context: Context): DialView => {
  const { kind, id, step, no, total, giver, hint, order, endsAt, gains, ends, target, aims, leans, queue } = stage;
  const turn = secretOfDial(stage);
  const me = personOn(game, actor.device)?.id;
  const isGiving = step === "hinting" && holdsSecret(game, turn, actor, context);
  const isShown = step === "shown";
  const next = nextIn(game, queue);
  const guests = order.filter(person => person !== me && playsFor(game, actor, person, context));
  return {
    ...{ kind, id, step, no, total, giver, hint, order, endsAt, gains },
    from: ends?.from ?? "",
    to: ends?.to ?? "",
    // why: a phone that goes around must not show it any more, and the giver's own phone stays with the giver.
    target: isGiving || isShown || (me === giver && step === "aiming") ? target : null,
    isGiving,
    mayChange: isGiving && !stage.isSwapped,
    aimed: Object.keys(aims),
    mine: me === undefined ? null : (aims[me] ?? leans[me] ?? null),
    guests: guests.filter(person => atTable(game).some(one => one.id === person)),
    aims: isShown ? aims : {},
    isMyTurn: playsFor(game, actor, giver, context),
    mustHandOver: mustTakeSecret(game, turn, actor, context),
    next,
    mayMiss: mayMiss(game, giver, next === null, context),
  };
};
