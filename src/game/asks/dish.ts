import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { keyFor } from "#game/letters.ts";
import { personAt } from "#game/people.ts";
import { COOK_SECONDS, LAST_LETTER_POINTS, LETTER_POINTS, MOST_PINCHES, OPEN_SHARE } from "#game/rules.ts";
import type { Award, Context, DishAsk, Game } from "#game/types.ts";
import { canTakeLetter, nextForLetter, takeLetterTurn } from "#game/whose-letter.ts";

const FEWEST_KEYS = 3;

const keysOf = (word: string) => new Set(Array.from(word).flatMap(letter => keyFor(letter) ?? []));

const lastCook = ({ stage }: Game) =>
  stage?.kind === "round" && !stage.isOver && stage.ask.kind === "dish" ? stage.ask.cook : null;

// what: who picks a letter now, and who gets ready meanwhile.
const cooksAfter = (game: Game, before: string | null, wanted: string | null, context: Context) => {
  const isReady = wanted !== null && canTakeLetter(game, wanted, context);
  const cook = isReady ? wanted : nextForLetter(game, before, context);
  if (cook === null) return { cook, next: null };
  const next = nextForLetter(takeLetterTurn(game, cook, context), cook, context);
  return { cook, next: next === cook ? null : next };
};

export const newDish = (game: Game, context: Context): NewAsk | null => {
  const { bank, random, newId } = context;
  // why: a word of two letters is over before the turn has gone around.
  const items = bank.words.filter(({ word }) => keysOf(word).size >= FEWEST_KEYS);
  const drawn = drawFresh({ items, used: game.used.words, level: game.settings.level, random });
  if (drawn === null) return null;

  const { hint, word } = drawn.item;
  const keys = [...keysOf(word)];
  const given = shuffle(keys, random).slice(0, Math.round(keys.length * OPEN_SHARE));
  const cooks = cooksAfter(game, lastCook(game), null, context);
  return {
    used: { ...game.used, words: drawn.used },
    ask: { ...UNTIMED, kind: "dish", id: newId(), hint, word, given, tries: [], turnAt: 0, ...cooks },
    seconds: COOK_SECONDS,
  };
};

export const turnStart = ({ opensAt, turnAt }: DishAsk) => Math.max(opensAt, turnAt);

export const pinchesIn = ({ tries }: DishAsk) => tries.filter(({ isRight }) => !isRight).length;

const openedIn = ({ given, tries }: DishAsk) => new Set([...given, ...tries.map(({ letter }) => letter)]);

export const isCooked = (ask: DishAsk) => {
  const opened = openedIn(ask);
  return [...keysOf(ask.word)].every(key => opened.has(key));
};

export const isDishOver = (ask: DishAsk) => isCooked(ask) || pinchesIn(ask) >= MOST_PINCHES;

export const isTried = (ask: DishAsk, letter: string) => openedIn(ask).has(letter);

// why: whoever lets the time run out salts the dish as well, or a table that says nothing would never finish.
export const withTry = (ask: DishAsk, letter: string | null): DishAsk => {
  const isRight = letter !== null && keysOf(ask.word).has(letter);
  return { ...ask, tries: [...ask.tries, { person: ask.cook, letter, isRight }] };
};

export const withNextCook = (game: Game, ask: DishAsk, turnAt: number, context: Context): DishAsk => ({
  ...ask,
  ...cooksAfter(game, ask.cook, ask.next, context),
  turnAt,
  endsAt: turnAt + COOK_SECONDS * 1000,
});

export const isCookGone = (game: Game, { cook }: DishAsk) => cook === null || personAt(game, cook) === undefined;

export const dishAwards = (ask: DishAsk): Award[] => {
  const found = ask.tries.flatMap(({ person, isRight }) => (isRight && person !== null ? [person] : []));
  const finisher = isCooked(ask) ? found.at(-1) : undefined;
  return [...new Set(found)]
    .map(person => {
      const letters = found.filter(one => one === person).length;
      return { person, points: letters * LETTER_POINTS + (person === finisher ? LAST_LETTER_POINTS : 0) };
    })
    .sort((a, b) => b.points - a.points);
};

export const dishCells = (ask: DishAsk) => {
  const opened = openedIn(ask);
  return Array.from(ask.word, letter => {
    const key = keyFor(letter);
    return ask.isRevealed || key === null || opened.has(key) ? letter : null;
  });
};
