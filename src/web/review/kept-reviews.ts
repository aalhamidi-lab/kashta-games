import { useSyncExternalStore } from "react";
import * as v from "valibot";

import { ReviewSchema, type Review } from "#protocol/review.ts";
import { RequestError, send } from "#web/api.ts";
import { readSaved, save } from "#web/saved.ts";
import { Store } from "#web/table/store.ts";

const SAVED_AS = "reviews";
const MOST_KEPT = 12;
const TRY_AGAIN_MS = 60_000;

const STEPS = ["score", "best", "least", "trouble", "remark", "done"] as const;
export type Step = (typeof STEPS)[number];

const KeptSchema = v.object({ review: ReviewSchema, step: v.picklist(STEPS), isSent: v.boolean() });
type Kept = v.InferOutput<typeof KeptSchema>;

const store = new Store<Kept[]>(readSaved(SAVED_AS, v.array(KeptSchema)) ?? []);

const change = (kept: Kept[]) => {
  store.set(kept);
  save(SAVED_AS, kept);
};

const asSent = (kept: Kept): Kept => ({ ...kept, isSent: true });

const post = { isOnItsWay: false };

// why: a review that the server cannot read will never be read, and the ones behind it still have to go.
const isRefused = (error: unknown) => error instanceof RequestError && error.reason === "badRequest";

// what: sends whatever has not reached the owner, one at a time, and keeps it here until it does.
export const sendReviews = async (): Promise<void> => {
  const next = store.get().find(({ isSent }) => !isSent);
  if (post.isOnItsWay || next === undefined) return;
  post.isOnItsWay = true;
  const isOver = await send("POST", "reviews", next.review).then(() => true, isRefused);
  post.isOnItsWay = false;
  if (!isOver) {
    window.setTimeout(() => void sendReviews(), TRY_AGAIN_MS);
    return;
  }
  // why: an answer that was given while the last one traveled made a new review, and that one has yet to go.
  change(store.get().map(kept => (kept === next ? asSent(kept) : kept)));
  await sendReviews();
};

export const keepReview = (review: Review, step: Step) => {
  const others = store.get().filter(kept => kept.review.evening !== review.evening);
  change([...others, { review, step, isSent: false }].slice(-MOST_KEPT));
  void sendReviews();
};

export const useKeptReview = (evening: string) =>
  useSyncExternalStore(store.subscribe, store.get).find(({ review }) => review.evening === evening);
