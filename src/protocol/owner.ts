import * as v from "valibot";

import { BankSchema } from "#content/schema.ts";
import { PLAYABLE, SettingsSchema } from "#game/index.ts";
import { CreditSchema } from "#protocol/messages.ts";
import { ReviewSummarySchema } from "#protocol/review.ts";

const DaySchema = v.object({ day: v.string(), visitors: v.number(), games: v.number(), players: v.number() });

const PlaySchema = v.object({ segment: v.picklist(PLAYABLE), count: v.number() });

export type PlayCount = v.InferOutput<typeof PlaySchema>;
export type DayStats = v.InferOutput<typeof DaySchema>;

// what: everything the owner's page shows. Every change answers with a fresh one, so the page never guesses.
export const OverviewSchema = v.object({
  bank: BankSchema,
  settings: SettingsSchema,
  credit: CreditSchema,
  stats: v.object({ online: v.number(), days: v.array(DaySchema), plays: v.array(PlaySchema) }),
  reviews: ReviewSummarySchema,
  canImport: v.boolean(),
});

export type Overview = v.InferOutput<typeof OverviewSchema>;

export const ImportedSchema = v.object({
  // what: whether the owner ever saved anything in the old site. If so, the settings came along with the rest.
  isFound: v.boolean(),
  items: v.number(),
  skipped: v.array(v.string()),
  images: v.number(),
  imagesLeft: v.number(),
});

export type Imported = v.InferOutput<typeof ImportedSchema>;
