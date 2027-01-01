import { atTable } from "#game/people.ts";
import type { Progress } from "#game/round-types.ts";
import type { Ask, Game, GlobeAsk, HuntAsk, SearchAsk, SureAsk } from "#game/types.ts";

type TurnAsk = HuntAsk | GlobeAsk | SureAsk | SearchAsk;

export const isHandedAround = (ask: Ask): ask is TurnAsk & { player: string } => "player" in ask && ask.player !== null;

export interface Slot {
  no: number;
  player: string | null;
  // what: whether others get the same before or after this one, and it has to be as hard for them.
  isTurn: boolean;
  // what: how hard the questions are when the table chose no level, or null when they may be anything.
  grade: number | null;
}

// why: somebody who plays alone has nobody to hand the phone to, and gets a whole round.
const aloneOnOnePhone = (game: Game) => {
  const [first, ...others] = atTable(game);
  return game.isOnePhone && others.length === 0 ? first?.id : undefined;
};

export const slotFor = (game: Game, { no, queue, terms }: Progress): Slot => {
  const [next] = queue;
  const grade = terms?.grade ?? null;
  return {
    no: terms?.step ?? no,
    player: next ?? aloneOnOnePhone(game) ?? null,
    isTurn: next !== undefined || grade !== null,
    grade,
  };
};
