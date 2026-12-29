import * as v from "valibot";

import { MAX_SHORT, MAX_TOPIC } from "#content/schema.ts";

export const LIMITS = {
  seats: [3, 30],
  talkSeconds: [10, 600],
  rateSeconds: [5, 120],
  answerSeconds: [5, 300],
  quizCount: [1, 50],
  fastCount: [1, 50],
} as const;

export const MAX_TITLE = 60;
export const MAX_CATEGORIES = 100;
export const MAX_PRIZES = 3;
export const MAX_PRIZE = MAX_TOPIC;

const whole = ([min, max]: readonly [number, number]) =>
  v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max));

export const SettingsSchema = v.object({
  title: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(MAX_TITLE)),
  tagline: v.pipe(v.string(), v.trim(), v.maxLength(MAX_TITLE)),
  seats: whole(LIMITS.seats),
  talkSeconds: whole(LIMITS.talkSeconds),
  rateSeconds: whole(LIMITS.rateSeconds),
  topics: v.picklist(["mix", "images", "texts"]),
  answerSeconds: whole(LIMITS.answerSeconds),
  quizCount: whole(LIMITS.quizCount),
  fastCount: whole(LIMITS.fastCount),
  level: v.nullable(v.picklist([1, 2, 3])),
  categories: v.pipe(v.array(v.pipe(v.string(), v.maxLength(MAX_SHORT))), v.maxLength(MAX_CATEGORIES)),
  // why: the settings that an owner saved before there was a nasheed have to stay readable.
  hasNasheed: v.optional(v.boolean(), true),
  hasNasheedInPlay: v.optional(v.boolean(), false),
  hasNarrator: v.optional(v.boolean(), true),
  // why: whoever runs the evening may put their own prizes in the winner's boxes, and settings from before have none.
  prizes: v.optional(
    v.pipe(v.array(v.pipe(v.string(), v.trim(), v.maxLength(MAX_PRIZE))), v.maxLength(MAX_PRIZES)),
    []
  ),
});

export const SettingsPatchSchema = v.partial(SettingsSchema);

export type Settings = v.InferOutput<typeof SettingsSchema>;
export type SettingsPatch = v.InferOutput<typeof SettingsPatchSchema>;

export const withPatch = (settings: Settings, patch: SettingsPatch): Settings => ({
  title: patch.title ?? settings.title,
  tagline: patch.tagline ?? settings.tagline,
  seats: patch.seats ?? settings.seats,
  talkSeconds: patch.talkSeconds ?? settings.talkSeconds,
  rateSeconds: patch.rateSeconds ?? settings.rateSeconds,
  topics: patch.topics ?? settings.topics,
  answerSeconds: patch.answerSeconds ?? settings.answerSeconds,
  quizCount: patch.quizCount ?? settings.quizCount,
  fastCount: patch.fastCount ?? settings.fastCount,
  level: patch.level === undefined ? settings.level : patch.level,
  categories: patch.categories ?? settings.categories,
  hasNasheed: patch.hasNasheed ?? settings.hasNasheed,
  hasNasheedInPlay: patch.hasNasheedInPlay ?? settings.hasNasheedInPlay,
  hasNarrator: patch.hasNarrator ?? settings.hasNarrator,
  prizes: patch.prizes ?? settings.prizes,
});

export const DEFAULT_SETTINGS: Settings = {
  title: "ملح اللمّة",
  tagline: "منافسة ووناسة في جمعاتكم وطلعاتكم",
  seats: 8,
  talkSeconds: 60,
  rateSeconds: 10,
  topics: "mix",
  answerSeconds: 30,
  quizCount: 10,
  fastCount: 10,
  level: null,
  categories: [],
  hasNasheed: true,
  hasNasheedInPlay: false,
  hasNarrator: true,
  prizes: [],
};
