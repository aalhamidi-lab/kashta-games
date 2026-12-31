import { countIn, lapPartIn, LAPS, notExcused, spendTurn, withLap } from "#game/lap.ts";
import { partsAs, withFewest } from "#game/parts.ts";
import { atTable, personAt } from "#game/people.ts";
import type { Context, Game, LapPart, Outcome, Part, Person, Segment } from "#game/types.ts";

const hasPhoneHere = ({ device }: Person, { present }: Context) => device !== null && present.has(device);

const withExcused = (game: Game, part: LapPart, person: string): Game => ({
  ...game,
  excused: [...game.excused, { person, part }],
});

export const isExcused = ({ excused }: Game, part: Part | LapPart, id: string) =>
  excused.some(({ part: one, person }) => one === part && person === id);

// why: whoever is not here cannot take their turn, but a phone that is open says they are, whatever the host presses.
export const excuse = (game: Game, segment: Segment, id: string, context: Context): Outcome => {
  const part = lapPartIn(segment);
  const person = personAt(game, id);
  if (part === null || game.laps[part] === undefined) return "movedOn";
  if (person === undefined) return "unknownPerson";
  if (hasPhoneHere(person, context)) return "phoneIsHere";
  return withExcused(countIn(notExcused(game, part, id), part, id), part, id);
};

// why: everyone reads it when the host goes on without somebody.
export const missTurn = (game: Game, part: LapPart, id: string): Game =>
  withExcused(spendTurn(game, part, id), part, id);

export const isHereNow = (game: Game, id: string, context: Context) => {
  const person = personAt(game, id);
  return person !== undefined && hasPhoneHere(person, context);
};

// why: whoever has no phone here may be sitting there all the same, so they are put off once before they can be left out.
export const mayMiss = (game: Game, id: string, isLast: boolean, context: Context) =>
  atTable(game).length > 1 && !isHereNow(game, id, context) && (isLast || personAt(game, id)?.isPassed === true);

// why: whoever opens the game again while the lap is still on is here after all, and is waited for like the others.
export const welcomeBack = (game: Game, context: Context): Game =>
  game.excused.reduce((now, { person: id, part }) => {
    const lap = now.laps[part];
    if (lap === undefined || !isHereNow(now, id, context)) return now;
    return withLap(notExcused(now, part, id), part, { ...lap, had: lap.had.filter(one => one !== id) });
  }, game);

// why: a new lap cannot open with only people who were not here for the last one, so they join it like the others.
export const withoutAbsent = (game: Game, segment: Segment, context: Context): Game => {
  const part = lapPartIn(segment);
  if (part === null || game.laps[part] !== undefined) return game;
  const due = withFewest(atTable(game), partsAs(part));
  const isAbsent = ({ id }: Person) => isExcused(game, part, id) && !isHereNow(game, id, context);
  if (due.length === 0 || due.length === atTable(game).length || !due.every(isAbsent)) return game;
  const caughtUp = due.reduce((now, { id }) => spendTurn(now, part, id), game);
  return withLap(caughtUp, part, undefined);
};

export interface ExcusedIn {
  segment: Segment;
  people: string[];
}

export const excusedIn = (game: Game): ExcusedIn[] =>
  LAPS.map(({ segment, part }) => ({
    segment,
    people: atTable(game)
      .filter(({ id }) => isExcused(game, part, id))
      .map(({ id }) => id),
  })).filter(({ people }) => people.length > 0);
