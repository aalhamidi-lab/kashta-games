import { atTable } from "#game/people.ts";
import {
  DISHES_PER_ROUND,
  boardsFor,
  hasBoards,
  isPuzzleKind,
  POLLS_ALONE,
  PUZZLES_PER_ROUND,
  SAMES_PER_ROUND,
} from "#game/rules.ts";
import type { Game, RoundKind } from "#game/types.ts";
import { leftInLap } from "#game/whose-turn.ts";

// why: everyone says why once, and a lap that was stopped before its end goes on where it was.
const pollsToCome = (game: Game) => {
  const people = atTable(game).length;
  return people > 1 ? leftInLap(game, "poll") || people : POLLS_ALONE;
};

export const roundLength = (game: Game, segment: RoundKind) => {
  const { settings } = game;
  if (segment === "poll") return pollsToCome(game);
  if (segment === "dish") return DISHES_PER_ROUND;
  if (hasBoards(segment)) return boardsFor(segment, 0);
  if (isPuzzleKind(segment)) return PUZZLES_PER_ROUND;
  if (segment === "same") return SAMES_PER_ROUND;
  return segment === "fast" ? settings.fastCount : settings.quizCount;
};
