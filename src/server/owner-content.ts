import * as v from "valibot";

import { bundledBank } from "#content/bundled.ts";
import { withEdits } from "#content/edits.ts";
import { BankSchema, type Bank } from "#content/schema.ts";

const { images, removed } = BankSchema.entries;

// what: everything the owner changed. A room keeps a copy, and one from an older release may lack a part.
export const OwnerContentSchema = v.object({
  version: v.number(),
  edits: v.array(v.object({ id: v.string(), deck: v.string(), item: v.nullable(v.string()) })),
  images,
  removed,
});

export type OwnerContent = v.InferOutput<typeof OwnerContentSchema>;

export const ownerBank = ({ edits, ...rest }: OwnerContent): Bank => ({
  ...withEdits(bundledBank, edits),
  images: rest.images,
  removed: rest.removed,
});
