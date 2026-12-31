import { isHandedAround } from "#game/asks/in-turn.ts";
import { shuffle } from "#game/chance.ts";
import { isExcused } from "#game/excused.ts";
import { lapPartIn } from "#game/lap.ts";
import { atTable, isOnOnePhone, withoutPhone } from "#game/people.ts";
import type { Progress } from "#game/round-types.ts";
import { boardsFor, hasBoards } from "#game/rules.ts";
import { MIDDLE_STEP, newTerms } from "#game/terms.ts";
import type { Ask, Context, Game, Round, RoundKind } from "#game/types.ts";

// what: how often everyone plays at once in a round, or none where no board comes up for everyone.
export const boardsIn = (game: Game, segment: RoundKind, context: Context) =>
  hasBoards(segment) && !isOnOnePhone(game, context) ? boardsFor(segment, withoutPhone(game).length) : 0;

// why: whoever the host said is not here is not called again on every board of the same round.
export const guestsHere = (game: Game, segment: RoundKind) => {
  const part = lapPartIn(segment);
  return withoutPhone(game).filter(({ id }) => part === null || !isExcused(game, part, id));
};

export const asksIn = (game: Game, { segment, no, queue, board, boards }: Progress) =>
  no + queue.length + (boards - board) * (1 + guestsHere(game, segment).length);

export const isForAll = ({ boards, queue }: Pick<Round, "boards" | "queue">) => boards > 0 && queue.length === 0;

// what: the next board for everyone, and after it one just like it for each person without a phone.
export const nextBoard = (game: Game, progress: Progress, context: Context): Progress => {
  const { segment, board, boards } = progress;
  const step = boards === 1 ? MIDDLE_STEP : board;
  const isEven = guestsHere(game, segment).length > 0;
  const terms = isEven ? newTerms(game, segment, step, context) : { level: game.settings.level, grade: null, step };
  return { ...progress, board: board + 1, terms };
};

export const guestsInOrder = (game: Game, segment: RoundKind, context: Context) =>
  shuffle(
    guestsHere(game, segment).map(({ id }) => id),
    context.random
  );

export const isAfterGuest = (game: Game, ask: Ask | null) =>
  ask !== null &&
  isHandedAround(ask) &&
  atTable(game).some(({ device }) => device !== null && game.hosts.includes(device));
