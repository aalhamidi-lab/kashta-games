import type { ClosingView } from "#game/index.ts";
import { useRatingDue } from "#web/stage/closing/use-rating-due.ts";
import { useReview } from "#web/stage/closing/use-review.ts";
import { RatingGrid } from "#web/ui/rating-grid.tsx";
import { useSettled } from "#web/ui/use-settled.ts";

// why: when the one phone of the table is the screen, the mark that they agreed on has to be given right here.
export const TvMark = ({ closing }: { closing: ClosingView }) => {
  const isDue = useRatingDue(closing);
  const isStill = useSettled(isDue ? "asked" : "waiting");
  const { step, give } = useReview(closing, isStill);
  return isDue && step === "score" && <RatingGrid value={null} onChoose={give} />;
};
