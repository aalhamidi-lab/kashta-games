import * as v from "valibot";

import { SegmentsSchema } from "#content/schema.ts";
import { MAX_RATING, PLAYABLE } from "#game/index.ts";

// what: what may tire whoever runs the game. "none" is an answer too, and tells it apart from a question passed over.
export const TROUBLES = ["none", "joining", "choosing", "points", "time", "sound", "screen", "network"] as const;
export type Trouble = (typeof TROUBLES)[number];

export const MAX_REMARK = 300;

// why: it is the number that people see, such as «٢٫٠٤».
const releaseSchema = v.pipe(v.string(), v.regex(/^[٠-٩]{1,3}٫[٠-٩]{1,3}$/));

const keySchema = v.pipe(v.string(), v.regex(/^[\da-z]{4,40}$/));

// why: the owner reads it without knowing whose it is, so it carries no name, no code and no device.
export const ReviewSchema = v.object({
  id: keySchema,
  evening: keySchema,
  // why: a page from before the reviews were told apart does not say which release it is.
  release: v.optional(v.nullable(releaseSchema), null),
  score: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RATING)),
  best: v.nullable(v.picklist(PLAYABLE)),
  // why: a page that was open before this question came sends no answer to it, and the rest still counts.
  least: v.optional(v.nullable(v.picklist(PLAYABLE)), null),
  played: SegmentsSchema,
  isHost: v.boolean(),
  trouble: v.nullable(v.picklist(TROUBLES)),
  remark: v.pipe(v.string(), v.trim(), v.maxLength(MAX_REMARK)),
});

export type Review = v.InferOutput<typeof ReviewSchema>;

const count = v.number();

export const ReviewSummarySchema = v.object({
  count,
  evenings: count,
  average: v.nullable(v.number()),
  // what: how many gave each mark, from one to ten.
  scores: v.array(count),
  segments: v.array(v.object({ segment: v.picklist(PLAYABLE), played: count, best: count, least: count })),
  mostLiked: v.array(v.picklist(PLAYABLE)),
  leastLiked: v.array(v.picklist(PLAYABLE)),
  hosts: count,
  troubles: v.array(v.object({ trouble: v.picklist(TROUBLES), count })),
  remarks: v.array(
    v.object({ id: v.string(), day: v.string(), score: v.number(), isHost: v.boolean(), text: v.string() })
  ),
});

export type ReviewSummary = v.InferOutput<typeof ReviewSummarySchema>;

export const AllReviewsSchema = v.object({
  all: ReviewSummarySchema,
  releases: v.array(v.object({ release: v.nullable(releaseSchema), summary: ReviewSummarySchema })),
});

export type AllReviews = v.InferOutput<typeof AllReviewsSchema>;
