import { useState } from "react";

import type { ClosingView, Segment } from "#game/index.ts";
import type { Review, Trouble } from "#protocol/review.ts";
import { RELEASE_NO } from "#web/copy/releases.ts";
import { newKey } from "#web/new-key.ts";
import { keepReview, useKeptReview, type Step } from "#web/review/kept-reviews.ts";
import { playCue } from "#web/sound/cues.ts";
import { stepAfter, stepsOf } from "#web/stage/closing/review-steps.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { useSettled } from "#web/ui/use-settled.ts";

const reviewOf = ({ id: evening, mine, played }: ClosingView, isHost: boolean): Review | null =>
  mine === null
    ? null
    : {
        id: newKey(),
        evening,
        release: RELEASE_NO,
        score: mine.score,
        best: mine.best,
        least: null,
        played,
        isHost,
        trouble: null,
        remark: "",
      };

// what: one question at a time. Each answer goes at once, because most people put the phone away after the first.
export const useReview = (closing: ClosingView, isStill: boolean) => {
  const { isHost } = useView();
  const act = useAct();
  const kept = useKeptReview(closing.id);
  const [isAgain, setIsAgain] = useState(false);
  const review = kept?.review ?? reviewOf(closing, isHost);
  const saved: Step = kept?.step ?? (review === null ? "score" : "done");
  const step = isAgain ? "score" : saved;
  // why: the next question stands where the last one stood, and the same finger may land twice.
  const isStepSettled = useSettled(step);
  const isSettled = isStepSettled && isStill;

  const answer = (next: Review) => {
    if (!isSettled) return;
    playCue("tap");
    setIsAgain(false);
    keepReview(
      { ...next, isHost, played: closing.played, release: RELEASE_NO },
      stepAfter(stepsOf(closing, isHost), step)
    );
    if (step === "score" || step === "best") {
      void act({ type: "review", evening: closing.id, score: next.score, best: next.best });
    }
  };
  const give = (score: number) => {
    const blank = {
      id: newKey(),
      evening: closing.id,
      release: RELEASE_NO,
      best: null,
      least: null,
      trouble: null,
      remark: "",
    };
    answer({ ...blank, isHost, played: closing.played, ...review, score });
  };
  const add = (part: Partial<Review>) => {
    if (review !== null) answer({ ...review, ...part });
  };
  // why: whoever thinks again and calls their least liked segment the best cannot mean both.
  const pickBest = (best: Segment | null) =>
    add(best !== null && best === review?.least ? { best, least: null } : { best });
  return {
    step,
    review,
    isSettled,
    isSent: kept?.isSent ?? true,
    give,
    pickBest,
    pickLeast: (least: Segment | null) => add({ least }),
    pickTrouble: (trouble: Trouble | null) => add({ trouble }),
    say: (remark: string) => add({ remark }),
    startAgain: () => setIsAgain(true),
  };
};
