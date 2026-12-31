import { pickOne } from "#game/chance.ts";
import type { Terms } from "#game/lap-types.ts";
import { lapPartIn } from "#game/lap.ts";
import type { Context, Game, RoundKind } from "#game/types.ts";

const GRADES = [1, 2, 3] as const;
export const MIDDLE_STEP = 1;

// why: the table chooses a level once for a lap, or whoever plays after it was changed would have it easier.
export const newTerms = ({ settings: { level }, stage }: Game, segment: RoundKind, step: number, context: Context) => {
  // why: on one phone the globe climbs with each round and not with each question.
  const before = stage?.kind === "round" && stage.isOver && stage.segment === segment ? stage.terms?.grade : undefined;
  const grade =
    segment === "globe" ? Math.min(GRADES.length, (before ?? 0) + 1) : (pickOne(GRADES, context.random) ?? 1);
  return { level, grade, step } satisfies Terms;
};

// why: whoever goes on with a lap that was cut plays what the others played.
export const termsFor = (game: Game, segment: RoundKind, context: Context) => {
  const part = lapPartIn(segment);
  const left = part === null ? null : game.laps[part]?.terms;
  return left ?? newTerms(game, segment, MIDDLE_STEP, context);
};
