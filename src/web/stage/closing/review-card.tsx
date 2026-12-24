import type { ClosingView } from "#game/index.ts";
import { TROUBLES } from "#protocol/review.ts";
import { TROUBLE_TEXT } from "#web/copy/closing.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { RemarkForm } from "#web/stage/closing/remark-form.tsx";
import { useReview } from "#web/stage/closing/use-review.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";
import { RatingGrid } from "#web/ui/rating-grid.tsx";

import styles from "#web/stage/closing/review-card.module.css";

const BEST = "وش أحلى فقرة في السهرة؟";
const TROUBLE = "وش أكثر شي أتعبك في الإدارة؟";

// what: what this phone says about the game, one question at a time in the same place.
export const ReviewCard = ({ closing }: { closing: ClosingView }) => {
  const { step, review, isSettled, isSent, give, pickBest, pickTrouble, say, startAgain } = useReview(closing);
  const isOnePhone = useIsOnePhone();
  return (
    <div role="group" aria-label="رأيك في اللعبة" aria-disabled={!isSettled} className={styles.card}>
      {step === "score" && (
        <>
          <h2 className={styles.question}>كم تستاهل اللعبة من ١٠؟</h2>
          <RatingGrid tone="mist" value={review?.score ?? null} onChoose={give} />
          <p className={styles.note}>
            {isOnePhone ? "رأيكم يوصل لصاحب اللعبة بدون أسماء" : "رأيك يوصل لصاحب اللعبة بدون اسمك"}
          </p>
        </>
      )}
      {step === "best" && (
        <>
          <h2 className={styles.question}>{BEST}</h2>
          <Chips
            label={BEST}
            isLabelHidden
            chips={closing.played.map(segment => ({
              key: segment,
              label: SEGMENT_NAME[segment],
              isOn: review?.best === segment,
              onPress: () => pickBest(segment),
            }))}
          />
          <Button tone="plain" size="small" onClick={() => pickBest(null)}>
            تخطّى
          </Button>
        </>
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
            تخطّى
          </Button>
        </>
      )}
      {step === "remark" && <RemarkForm first={review?.remark ?? ""} onSay={say} />}
      {step === "done" && (
        <>
          <h2 className={styles.question}>شكرًا على رأيك!</h2>
          <p className={styles.note}>
            {isSent ? "وصل لصاحب اللعبة بدون أسماء" : "نرسله لصاحب اللعبة، وإذا النت مقطوع يوصل أول ما يرجع"}
          </p>
          <Button tone="plain" size="small" onClick={startAgain}>
            غيّر رأيك
          </Button>
        </>
      )}
    </div>
  );
};
