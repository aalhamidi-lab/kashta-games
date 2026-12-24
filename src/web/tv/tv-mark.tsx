import type { ClosingView } from "#game/index.ts";
import { useReview } from "#web/stage/closing/use-review.ts";
import { RatingGrid } from "#web/ui/rating-grid.tsx";

// why: when the one phone of the table is the screen, the mark that they agreed on has to be given right here.
export const TvMark = ({ closing }: { closing: ClosingView }) => {
  const { step, give } = useReview(closing);
  return step === "score" && <RatingGrid value={null} onChoose={give} />;
};
