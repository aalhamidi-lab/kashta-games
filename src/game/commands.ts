import * as v from "valibot";

import { MAX_ENDING, MAX_HINT, MAX_LINE_WORDS, MAX_SHORT, MAX_SIGHTS, MAX_TOPIC } from "#content/schema.ts";
import { LETTERS } from "#game/letters.ts";
import { LONGEST_PLAN } from "#game/plan.ts";
import { BOXES } from "#game/prize.ts";
import { FACES, MAX_RATING, SURE_POINTS } from "#game/rules.ts";
import { SettingsPatchSchema } from "#game/settings.ts";

const LONGEST_ID = 40;
const MOST_OPTIONS = 6;
const MOST_TARGETS = 60;
const MOST_CELLS = 100;
const MOST_PAIRS = 1000;
const WHOLE_DIAL = 100;

const idSchema = v.pipe(v.string(), v.minLength(1), v.maxLength(LONGEST_ID));
const textSchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(MAX_SHORT));
const turnSchema = v.pipe(v.number(), v.integer(), v.minValue(0));
const lieSchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(MAX_TOPIC));
const hintSchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(MAX_HINT));
const endingSchema = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(MAX_ENDING));
const momentSchema = v.pipe(v.number(), v.finite());
const ratingSchema = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RATING));
const placeSchema = (count: number) => v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(count - 1));

const segmentSchema = v.picklist([
  "idle",
  "closing",
  "titles",
  "talk",
  "story",
  "wisdom",
  "kind",
  "quiz",
  "verse",
  "poll",
  "same",
  "hello",
  "mates",
  "fast",
  "word",
  "dish",
  "line",
  "balloons",
  "whack",
  "globe",
  "sure",
  "land",
  "prophet",
  "recall",
  "search",
  "outsider",
  "taboo",
  "bomb",
  "bluff",
  "funny",
  "tale",
  "sketch",
  "dial",
]);

const PlayerCommandSchema = v.variant("type", [
  v.object({ type: v.literal("join"), name: v.string(), isReturning: v.optional(v.boolean(), false) }),
  v.object({ type: v.literal("leave") }),
  v.object({ type: v.literal("face"), face: placeSchema(FACES) }),
  v.object({ type: v.literal("name"), name: v.string() }),
  v.object({ type: v.literal("changeTopic"), turn: idSchema }),
  v.object({ type: v.literal("begin"), turn: idSchema }),
  v.object({ type: v.literal("finish"), turn: idSchema }),
  v.object({ type: v.literal("decline"), stage: idSchema, person: idSchema }),
  v.object({ type: v.literal("rate"), turn: idSchema, value: ratingSchema }),
  v.object({ type: v.literal("answer"), ask: idSchema, option: placeSchema(MOST_OPTIONS), at: momentSchema }),
  v.object({ type: v.literal("tell"), ask: idSchema, option: placeSchema(MOST_OPTIONS) }),
  v.object({ type: v.literal("sure"), ask: idSchema, points: v.picklist(SURE_POINTS), at: momentSchema }),
  v.object({ type: v.literal("same"), ask: idSchema, isMe: v.boolean(), at: momentSchema }),
  v.object({ type: v.literal("guess"), ask: idSchema, text: textSchema, at: momentSchema }),
  v.object({ type: v.literal("letter"), ask: idSchema, letter: v.picklist(LETTERS), at: momentSchema }),
  v.object({
    type: v.literal("arrange"),
    ask: idSchema,
    order: v.pipe(v.array(placeSchema(MAX_LINE_WORDS)), v.maxLength(MAX_LINE_WORDS)),
    at: momentSchema,
  }),
  v.object({
    type: v.literal("recall"),
    ask: idSchema,
    options: v.pipe(v.array(placeSchema(MAX_SIGHTS)), v.maxLength(MAX_SIGHTS)),
    at: momentSchema,
  }),
  v.object({ type: v.literal("hit"), ask: idSchema, target: placeSchema(MOST_TARGETS), at: momentSchema }),
  v.object({ type: v.literal("locate"), ask: idSchema, country: idSchema, at: momentSchema }),
  v.object({
    type: v.literal("trace"),
    ask: idSchema,
    from: placeSchema(MOST_CELLS),
    to: placeSchema(MOST_CELLS),
    at: momentSchema,
  }),
  v.object({ type: v.literal("takeOver") }),
  v.object({ type: v.literal("openBox"), evening: idSchema, box: placeSchema(BOXES) }),
  v.object({
    type: v.literal("review"),
    evening: idSchema,
    score: ratingSchema,
    best: v.nullable(segmentSchema),
  }),
]);

const HostCommandSchema = v.variant("type", [
  v.object({ type: v.literal("segment"), segment: segmentSchema }),
  v.object({ type: v.literal("resume"), segment: segmentSchema }),
  v.object({ type: v.literal("miss"), stage: idSchema, person: idSchema }),
  v.object({ type: v.literal("excuse"), segment: segmentSchema, person: idSchema }),
  v.object({ type: v.literal("plan"), rest: v.pipe(v.array(segmentSchema), v.maxLength(LONGEST_PLAN)) }),
  v.object({ type: v.literal("draw"), after: v.nullable(idSchema) }),
  v.object({ type: v.literal("judge"), turn: idSchema, value: v.nullable(ratingSchema) }),
  v.object({ type: v.literal("startRound") }),
  v.object({ type: v.literal("reveal"), ask: idSchema }),
  v.object({ type: v.literal("next"), ask: idSchema }),
  v.object({ type: v.literal("stopRound"), round: idSchema }),
  v.object({ type: v.literal("showTitles"), titles: idSchema }),
  v.object({ type: v.literal("showMarks"), evening: idSchema }),
  v.object({ type: v.literal("settings"), patch: SettingsPatchSchema }),
  v.object({ type: v.literal("raise"), ask: idSchema, person: idSchema, isUp: v.boolean() }),
  v.object({ type: v.literal("passTurn"), ask: idSchema }),
  v.object({ type: v.literal("award"), person: idSchema, ask: v.optional(idSchema) }),
  v.object({ type: v.literal("undo") }),
  v.object({ type: v.literal("clearPoints") }),
  v.object({ type: v.literal("way"), isOnePhone: v.boolean() }),
  v.object({ type: v.literal("seat"), name: v.string() }),
  v.object({ type: v.literal("rename"), person: idSchema, name: v.string() }),
  v.object({ type: v.literal("unseat"), person: idSchema }),
  v.object({ type: v.literal("letBack"), person: idSchema }),
  v.object({ type: v.literal("newGame") }),
  v.object({ type: v.literal("promote"), person: idSchema }),
]);

// why: each names the game it is for, and what was on the stage, so a late press does nothing to what came after.
const PartyCommandSchema = v.variant("type", [
  v.object({ type: v.literal("openCard"), game: idSchema, person: idSchema }),
  v.object({ type: v.literal("closeCard"), game: idSchema, person: idSchema }),
  v.object({ type: v.literal("nextPair"), game: idSchema, pair: placeSchema(MOST_PAIRS) }),
  v.object({ type: v.literal("askMore"), game: idSchema }),
  v.object({ type: v.literal("vote"), game: idSchema, person: idSchema, suspect: idSchema }),
  v.object({ type: v.literal("guessTopic"), game: idSchema, option: placeSchema(MOST_OPTIONS) }),
  v.object({ type: v.literal("describe"), game: idSchema, no: placeSchema(MOST_PAIRS) }),
  v.object({ type: v.literal("takeCard"), game: idSchema, no: placeSchema(MOST_PAIRS) }),
  v.object({ type: v.literal("gotWord"), game: idSchema, card: idSchema, person: idSchema, at: momentSchema }),
  v.object({ type: v.literal("passWord"), game: idSchema, card: idSchema, at: momentSchema }),
  v.object({ type: v.literal("banWord"), game: idSchema, card: idSchema, at: momentSchema }),
  v.object({ type: v.literal("passSpeaker"), game: idSchema, no: placeSchema(MOST_PAIRS) }),
  v.object({
    type: v.literal("answerBomb"),
    game: idSchema,
    turn: turnSchema,
    option: placeSchema(MOST_OPTIONS),
    at: momentSchema,
  }),
  v.object({ type: v.literal("passBomb"), game: idSchema, turn: turnSchema }),
  v.object({ type: v.literal("writeLie"), game: idSchema, no: turnSchema, person: idSchema, text: lieSchema }),
  v.object({ type: v.literal("pickAnswer"), game: idSchema, person: idSchema, answer: idSchema }),
  v.object({ type: v.literal("lean"), game: idSchema, person: idSchema, choice: idSchema }),
  v.object({ type: v.literal("dropAnswer"), game: idSchema, answer: idSchema }),
  v.object({ type: v.literal("swap"), game: idSchema, no: turnSchema }),
  v.object({ type: v.literal("writeEnding"), game: idSchema, no: turnSchema, person: idSchema, text: endingSchema }),
  v.object({ type: v.literal("chooseTale"), game: idSchema, no: turnSchema, isTrue: v.boolean() }),
  v.object({ type: v.literal("changeTale"), game: idSchema, no: turnSchema }),
  v.object({ type: v.literal("endTale"), game: idSchema, no: turnSchema }),
  v.object({ type: v.literal("judgeTale"), game: idSchema, no: turnSchema, person: idSchema, isTrue: v.boolean() }),
  v.object({ type: v.literal("takeTurn"), game: idSchema, no: turnSchema }),
  v.object({ type: v.literal("changeCard"), game: idSchema, no: turnSchema }),
  v.object({
    type: v.literal("guessSketch"),
    game: idSchema,
    no: turnSchema,
    person: idSchema,
    text: lieSchema,
    at: momentSchema,
  }),
  v.object({ type: v.literal("nameSketch"), game: idSchema, no: turnSchema, isNaming: v.boolean() }),
  v.object({ type: v.literal("knewSketch"), game: idSchema, no: turnSchema, person: idSchema }),
  v.object({ type: v.literal("giveHint"), game: idSchema, no: turnSchema, text: hintSchema }),
  v.object({
    type: v.literal("aim"),
    game: idSchema,
    no: turnSchema,
    person: idSchema,
    place: placeSchema(WHOLE_DIAL + 1),
    isFinal: v.boolean(),
  }),
  v.object({ type: v.literal("push"), game: idSchema, step: idSchema }),
]);

export const CommandSchema = v.union([PlayerCommandSchema, HostCommandSchema, PartyCommandSchema]);

export type PlayerCommand = v.InferOutput<typeof PlayerCommandSchema>;
export type HostCommand = v.InferOutput<typeof HostCommandSchema>;
export type PartyCommand = v.InferOutput<typeof PartyCommandSchema>;
export type Command = PlayerCommand | HostCommand | PartyCommand;
