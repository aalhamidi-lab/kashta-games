import * as v from "valibot";

import { isCountry } from "#content/countries.ts";
import { PLAYABLE } from "#game/rules.ts";

export const MAX_TEXT = 400;
export const MAX_SHORT = 80;
export const WRONG_OPTIONS = 5;
export const MAX_POLL_OPTIONS = 6;
export const MAX_TASTES = 4;
export const MAX_LINE_WORDS = 60;
export const MAX_TOPIC = 40;
// why: up to fourteen of these stand on one television at once.
export const MAX_ENDING = 60;
export const MAX_ON_BALLOON = 18;
export const MAX_ALSO = 6;
// why: the word stands above the dial on every screen, and a long one would describe the place outright.
export const MAX_HINT = 24;
export const FEWEST_BALLOONS = 4;
export const MAX_BALLOONS = 40;

const line = (max: number) => v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(max));

export const ItemIdSchema = v.pipe(v.string(), v.regex(/^[a-z]-[\da-z]{4,40}$/));

const levelSchema = v.nullable(v.picklist([1, 2, 3]));
// why: what an owner wrote before everything had a level has to stay readable.
const level = v.optional(levelSchema, null);

const distinct = (texts: string[]) => new Set(texts).size === texts.length;

export const QuestionSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    category: line(MAX_SHORT),
    text: line(MAX_TEXT),
    answer: line(MAX_TEXT),
    wrong: v.pipe(v.array(line(MAX_TEXT)), v.length(WRONG_OPTIONS)),
    reference: v.pipe(v.string(), v.trim(), v.maxLength(MAX_TEXT)),
    level: levelSchema,
  }),
  v.check(({ answer, wrong }) => distinct([answer, ...wrong]), "repeatedOption")
);

export const PromptSchema = v.object({ id: ItemIdSchema, text: line(MAX_TEXT), level });

// why: a sentence that fits some at the table and not others has to be read in one look.
export const HabitSchema = v.object({ id: ItemIdSchema, text: line(MAX_SHORT), level });

export const HelloSchema = v.object({ id: ItemIdSchema, text: line(MAX_SHORT), level });

// why: several of these have to stand in one row on the television, with the faces of whoever guessed them.
export const TasteSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    text: line(MAX_TOPIC),
    options: v.pipe(v.array(line(MAX_TOPIC)), v.minLength(2), v.maxLength(MAX_TASTES)),
  }),
  v.check(({ options }) => distinct(options), "repeatedOption")
);

export const PollSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    text: line(MAX_TEXT),
    options: v.pipe(v.array(line(MAX_TEXT)), v.minLength(2), v.maxLength(MAX_POLL_OPTIONS)),
  }),
  v.check(({ options }) => distinct(options), "repeatedOption")
);

export const WordSchema = v.object({ id: ItemIdSchema, hint: line(MAX_SHORT), word: line(MAX_SHORT), level });

export const wordsOf = (halves: [string, string]) => halves.join(" ").split(/\s+/).filter(Boolean);

export const LineSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    halves: v.tuple([line(MAX_TEXT), line(MAX_TEXT)]),
    poet: v.pipe(v.string(), v.trim(), v.maxLength(MAX_SHORT)),
  }),
  v.check(({ halves }) => wordsOf(halves).length <= MAX_LINE_WORDS, "tooManyWords")
);

const balloonWords = v.pipe(v.array(line(MAX_ON_BALLOON)), v.minLength(FEWEST_BALLOONS), v.maxLength(MAX_BALLOONS));

// what: a topic with the words that belong to it, and others to stay away from.
export const BalloonsSchema = v.pipe(
  v.object({ id: ItemIdSchema, topic: line(MAX_TOPIC), right: balloonWords, wrong: balloonWords, level }),
  v.check(({ right, wrong }) => distinct([...right, ...wrong]), "repeatedOption")
);

export const PlaceSchema = v.object({
  id: ItemIdSchema,
  text: line(MAX_SHORT),
  country: v.pipe(v.string(), v.check(isCountry, "unknownCountry")),
  level: levelSchema,
});

export const TownSchema = v.object({ id: ItemIdSchema, place: line(MAX_TOPIC), hint: line(MAX_SHORT), level });

export const FEWEST_CLUES = 3;
export const MAX_CLUES = 5;

// why: the clues go from the hardest to the easiest, and every one of them has its source.
export const ProphetSchema = v.object({
  id: ItemIdSchema,
  level,
  name: line(MAX_ON_BALLOON),
  clues: v.pipe(v.array(line(MAX_TEXT)), v.minLength(FEWEST_CLUES), v.maxLength(MAX_CLUES)),
  reference: line(MAX_TEXT),
});

export const MIN_SIGHTS = 16;
export const MAX_SIGHTS = 30;

// why: each thing to remember is a picture and its name, such as «⛺ خيمة», so the lookalikes share a kind.
export const SightsSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    topic: line(MAX_TOPIC),
    items: v.pipe(v.array(line(MAX_ON_BALLOON)), v.minLength(MIN_SIGHTS), v.maxLength(MAX_SIGHTS)),
  }),
  v.check(({ items }) => distinct(items), "repeatedOption")
);

export const FEWEST_SEARCHED = 7;
export const MOST_SEARCHED = 20;
export const LONGEST_SEARCHED = 7;

// why: every letter takes a cell of its own, so a word is one word, and no longer than the smallest grid.
const searchedWord = v.pipe(v.string(), v.trim(), v.regex(/^[ء-غف-ي]{3,7}$/u, "notOneWord"));

export const SearchSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    topic: line(MAX_TOPIC),
    words: v.pipe(v.array(searchedWord), v.minLength(FEWEST_SEARCHED), v.maxLength(MOST_SEARCHED)),
  }),
  v.check(({ words }) => distinct(words), "repeatedOption")
);

export const FEWEST_SECRETS = 8;
export const MOST_SECRETS = 30;

// why: everyone hears the topic, and the word they talk about hides among the others in it.
export const OutsiderSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    topic: line(MAX_TOPIC),
    words: v.pipe(v.array(line(MAX_ON_BALLOON)), v.minLength(FEWEST_SECRETS), v.maxLength(MOST_SECRETS)),
  }),
  v.check(({ words }) => distinct(words), "repeatedOption")
);

export const BANNED_WORDS = 4;

export const TabooSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    word: line(MAX_TOPIC),
    banned: v.pipe(v.array(line(MAX_TOPIC)), v.length(BANNED_WORDS)),
  }),
  v.check(({ word, banned }) => distinct([word, ...banned]), "repeatedOption")
);

export const BOMB_WRONG = 3;

// why: whoever holds the bomb reads this in a second, so the question and its answers are short.
export const BombSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    text: line(MAX_SHORT),
    answer: line(MAX_ON_BALLOON),
    wrong: v.pipe(v.array(line(MAX_ON_BALLOON)), v.length(BOMB_WRONG)),
  }),
  v.check(({ answer, wrong }) => distinct([answer, ...wrong]), "repeatedOption")
);

export const SketchSchema = v.object({
  id: ItemIdSchema,
  level,
  word: line(MAX_TOPIC),
  // why: other names for the same thing are right answers too.
  alike: v.optional(v.pipe(v.array(line(MAX_TOPIC)), v.maxLength(MAX_ALSO)), []),
});

export const DialSchema = v.pipe(
  v.object({ id: ItemIdSchema, level, from: line(MAX_ON_BALLOON), to: line(MAX_ON_BALLOON) }),
  v.check(({ from, to }) => from !== to, "repeatedOption")
);

export const FEWEST_DECOYS = 3;
export const MOST_DECOYS = 6;
export const MOST_ALIKE = 20;

export const BluffSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    level,
    text: line(MAX_TEXT),
    answer: line(MAX_TOPIC),
    alike: v.optional(v.pipe(v.array(line(MAX_TOPIC)), v.maxLength(MOST_ALIKE)), []),
    decoys: v.pipe(v.array(line(MAX_TOPIC)), v.minLength(FEWEST_DECOYS), v.maxLength(MOST_DECOYS)),
    reference: v.pipe(v.string(), v.trim(), v.maxLength(MAX_TEXT)),
  }),
  v.check(({ answer, decoys }) => distinct([answer, ...decoys]), "repeatedOption")
);

// why: a name from another release is passed over, so that it does not stop the rest from being read.
export const SegmentsSchema = v.pipe(
  v.array(v.string()),
  v.transform(names => PLAYABLE.filter(segment => names.includes(segment)))
);

export const BankSchema = v.object({
  questions: v.array(QuestionSchema),
  topics: v.array(PromptSchema),
  stories: v.array(PromptSchema),
  wisdom: v.array(PromptSchema),
  polls: v.array(PollSchema),
  habits: v.array(HabitSchema),
  hellos: v.array(HelloSchema),
  tastes: v.array(TasteSchema),
  words: v.array(WordSchema),
  lines: v.array(LineSchema),
  balloons: v.array(BalloonsSchema),
  places: v.array(PlaceSchema),
  towns: v.optional(v.array(TownSchema), []),
  prophets: v.optional(v.array(ProphetSchema), []),
  sights: v.optional(v.array(SightsSchema), []),
  searches: v.optional(v.array(SearchSchema), []),
  outsiders: v.optional(v.array(OutsiderSchema), []),
  taboos: v.optional(v.array(TabooSchema), []),
  bombs: v.optional(v.array(BombSchema), []),
  bluffs: v.optional(v.array(BluffSchema), []),
  openings: v.optional(v.array(PromptSchema), []),
  tales: v.optional(v.array(PromptSchema), []),
  sketches: v.optional(v.array(SketchSchema), []),
  dials: v.optional(v.array(DialSchema), []),
  images: v.optional(v.array(v.string()), []),
  // what: the segments that the owner took out of the game. Their content stays where it is.
  removed: v.optional(SegmentsSchema, []),
});

export type Question = v.InferOutput<typeof QuestionSchema>;
export type Prompt = v.InferOutput<typeof PromptSchema>;
export type BalloonTopic = v.InferOutput<typeof BalloonsSchema>;
export type Place = v.InferOutput<typeof PlaceSchema>;
export type Town = v.InferOutput<typeof TownSchema>;
export type Prophet = v.InferOutput<typeof ProphetSchema>;
export type Sights = v.InferOutput<typeof SightsSchema>;
export type Bank = v.InferOutput<typeof BankSchema>;
