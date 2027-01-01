import { useRef } from "react";

import type { ClosingView } from "#game/index.ts";
import { boxCall } from "#web/copy/closing.ts";
import { shareScores } from "#web/poster/share-scores.ts";
import { BoxLead } from "#web/stage/closing/box-lead.tsx";
import { PrizeBoxes } from "#web/stage/closing/prize-boxes.tsx";
import { ReviewCard } from "#web/stage/closing/review-card.tsx";
import { TableMark } from "#web/stage/closing/table-mark.tsx";
import { useGlideTo, useRatingDue } from "#web/stage/closing/use-rating-due.ts";
import { Winner } from "#web/stage/closing/winner.tsx";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { useIsUnder } from "#web/ui/use-is-under.ts";
import { useSettled } from "#web/ui/use-settled.ts";

import styles from "#web/stage/closing/closing-stage.module.css";

export const ClosingStage = ({ closing }: { closing: ClosingView }) => {
  const { people, settings, me } = useView();
  const boxesRef = useRef<HTMLDivElement>(null);
  const areUnder = useIsUnder(boxesRef);
  // why: the average can wait for the box, and the question that follows it would push the boxes further down.
  const isLed = closing.canOpen && areUnder;
  const isDue = useRatingDue(closing);
  const cardRef = useGlideTo();
  // why: the question comes in where a finger may be on its way to a box.
  const isStill = useSettled(isDue ? "asked" : "waiting");
  return (
    <section className={styles.closing}>
      <Grains kind="rain" />
      <div className={styles.head}>
        <Winner />
        {(isDue || isLed) && (
          <div className={cx(styles.slot, isLed && styles.led)}>
            <TableMark closing={closing} />
            {isLed && <BoxLead text={boxCall(closing, people, me)} rowRef={boxesRef} />}
          </div>
        )}
      </div>
      {isDue && closing.canRate && <ReviewCard closing={closing} cardRef={cardRef} isStill={isStill} />}
      <PrizeBoxes key={closing.id} closing={closing} rowRef={boxesRef} isLed={isLed} />
      <div className={styles.standing}>
        <ScoreLabel title="النقاط" subtitle="ترتيب السهرة" />
        <Button isWide onClick={() => void shareScores(people, settings)}>
          <Icon name="share" />
          شارك النتائج صورة
        </Button>
      </div>
    </section>
  );
};
