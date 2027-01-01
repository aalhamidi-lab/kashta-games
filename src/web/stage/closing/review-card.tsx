import type { RefCallback } from "react";

import type { ClosingView } from "#game/index.ts";
import { TROUBLES } from "#protocol/review.ts";
import { TROUBLE_TEXT } from "#web/copy/closing.ts";
import type { Step } from "#web/review/kept-reviews.ts";
import { RemarkForm } from "#web/stage/closing/remark-form.tsx";
import { maybeLeast } from "#web/stage/closing/review-steps.ts";
import { SegmentQuestion } from "#web/stage/closing/segment-question.tsx";
import { useReview } from "#web/stage/closing/use-review.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";
import { cx } from "#web/ui/cx.ts";
import { RatingGrid } from "#web/ui/rating-grid.tsx";

import styles from "#web/stage/closing/review-card.module.css";

const BEST = "وش أحلى فقرة في اللمّة؟";
const LEAST = "وش أقل فقرة أعجبتك؟";
const TROUBLE = "وش أكثر شي أتعبك في الإدارة؟";

const CAN_SKIP: ReadonlySet<Step> = new Set(["best", "least", "trouble"]);

interface ReviewCardProps {
  closing: ClosingView;
  cardRef: RefCallback<HTMLElement>;
  isStill: boolean;
}

// what: what this phone says about the game, one question at a time in the same place.
export const ReviewCard = ({ closing, cardRef, isStill }: ReviewCardProps) => {
  const { step, review, isSettled, isSent, give, pickBest, pickLeast, pickTrouble, say, startAgain } = useReview(
    closing,
    isStill
  );
  const { isOnePhone } = useView();
  return (
    <div
      ref={cardRef}
      role="group"
      aria-label="رأيك في «ملح اللمّة»"
      aria-disabled={!isSettled}
      className={cx(styles.card, CAN_SKIP.has(step) && styles.skippable)}
    >
      {step === "score" && (
        <>
          <h2 className={styles.question}>{"كم يستاهل «ملح\u00a0اللمّة» من ١٠؟"}</h2>
          <RatingGrid tone="mist" value={review?.score ?? null} onChoose={give} />
          <p className={styles.note}>
            {isOnePhone ? "رأيكم يوصل لصاحب «ملح اللمّة» بدون أسماء" : "رأيك يوصل لصاحب «ملح اللمّة» بدون اسمك"}
          </p>
        </>
      )}
      {step === "best" && (
        <SegmentQuestion question={BEST} segments={closing.played} chosen={review?.best} onChoose={pickBest} />
      )}
      {step === "least" && (
        <SegmentQuestion
          question={LEAST}
          segments={maybeLeast(closing.played, review?.best ?? null)}
          chosen={review?.least}
          onChoose={pickLeast}
        />
      )}
      {step === "trouble" && (
        <>
          <h2 className={styles.question}>{TROUBLE}</h2>
          <Chips
            label={TROUBLE}
            isLabelHidden
            chips={TROUBLES.map(trouble => ({
              key: trouble,
              label: TROUBLE_TEXT[trouble],
              isOn: review?.trouble === trouble,
              onPress: () => pickTrouble(trouble),
            }))}
          />
          <Button tone="plain" size="small" onClick={() => pickTrouble(null)}>
            تخطّ
          </Button>
        </>
      )}
      {step === "remark" && <RemarkForm first={review?.remark ?? ""} onSay={say} />}
      {step === "done" && (
        <>
          <h2 className={styles.question}>شكرًا على رأيك!</h2>
          <p className={styles.note}>
            {isSent ? "وصل لصاحب «ملح اللمّة» بدون أسماء" : "نرسله لصاحب «ملح اللمّة»، وإذا النت مقطوع يوصل أول ما يرجع"}
          </p>
          <Button tone="plain" size="small" onClick={startAgain}>
            غيّر رأيك
          </Button>
        </>
      )}
    </div>
  );
};
