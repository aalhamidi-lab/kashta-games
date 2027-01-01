import type { Progress } from "#game/round-types.ts";
import { boardsFor, hasBoards } from "#game/rules.ts";
import { MIDDLE_STEP } from "#game/terms.ts";
import type { Game, Round, RoundKind } from "#game/types.ts";

// what: how often everyone plays at once in a round, or none where no board comes up for everyone.
export const boardsIn = ({ isOnePhone }: Game, segment: RoundKind) =>
  hasBoards(segment) && !isOnePhone ? boardsFor(segment) : 0;

export const isForAll = ({ boards, queue }: Pick<Round, "boards" | "queue">) => boards > 0 && queue.length === 0;

// what: the next board for everyone, a step harder than the one before it.
export const nextBoard = ({ settings: { level } }: Game, progress: Progress): Progress => {
  const { board, boards } = progress;
  return { ...progress, board: board + 1, terms: { level, grade: null, step: boards === 1 ? MIDDLE_STEP : board } };
};
