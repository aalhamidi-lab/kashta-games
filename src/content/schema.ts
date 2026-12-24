import * as v from "valibot";

import { PLAYABLE, REMOVED_AT_FIRST } from "#game/rules.ts";

export const MAX_TEXT = 400;
export const MAX_SHORT = 80;
export const WRONG_OPTIONS = 5;
export const MAX_POLL_OPTIONS = 6;
export const MAX_LINE_WORDS = 60;

const line = (max: number) => v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(max));

export const ItemIdSchema = v.pipe(v.string(), v.regex(/^[a-z]-[\da-z]{4,40}$/));

const distinct = (texts: string[]) => new Set(texts).size === texts.length;

export const QuestionSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    category: line(MAX_SHORT),
    text: line(MAX_TEXT),
    answer: line(MAX_TEXT),
    wrong: v.pipe(v.array(line(MAX_TEXT)), v.length(WRONG_OPTIONS)),
    reference: v.pipe(v.string(), v.trim(), v.maxLength(MAX_TEXT)),
    level: v.nullable(v.picklist([1, 2, 3])),
  }),
  v.check(({ answer, wrong }) => distinct([answer, ...wrong]), "repeatedOption")
);

export const PromptSchema = v.object({ id: ItemIdSchema, text: line(MAX_TEXT) });

export const PollSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    text: line(MAX_TEXT),
    options: v.pipe(v.array(line(MAX_TEXT)), v.minLength(2), v.maxLength(MAX_POLL_OPTIONS)),
  }),
  v.check(({ options }) => distinct(options), "repeatedOption")
);

export const WordSchema = v.object({ id: ItemIdSchema, hint: line(MAX_SHORT), word: line(MAX_SHORT) });

export const wordsOf = (halves: [string, string]) => halves.join(" ").split(/\s+/).filter(Boolean);

export const LineSchema = v.pipe(
  v.object({
    id: ItemIdSchema,
    halves: v.tuple([line(MAX_TEXT), line(MAX_TEXT)]),
    poet: v.pipe(v.string(), v.trim(), v.maxLength(MAX_SHORT)),
  }),
  v.check(({ halves }) => wordsOf(halves).length <= MAX_LINE_WORDS, "tooManyWords")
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
  words: v.array(WordSchema),
  lines: v.array(LineSchema),
  images: v.optional(v.array(v.string()), []),
  // what: the segments that the owner took out of the game. Their content stays where it is.
  removed: v.optional(SegmentsSchema, [...REMOVED_AT_FIRST]),
});

export type Question = v.InferOutput<typeof QuestionSchema>;
export type Prompt = v.InferOutput<typeof PromptSchema>;
export type Bank = v.InferOutput<typeof BankSchema>;
