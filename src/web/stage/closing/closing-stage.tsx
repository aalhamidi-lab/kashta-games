import type { ClosingView } from "#game/index.ts";
import { shareScores } from "#web/poster/share-scores.ts";
import { useCalling } from "#web/stage/closing/ceremony.ts";
import { PrizeBoxes } from "#web/stage/closing/prize-boxes.tsx";
import { ReviewCard } from "#web/stage/closing/review-card.tsx";
import { TableMark } from "#web/stage/closing/table-mark.tsx";
import { Winner } from "#web/stage/closing/winner.tsx";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/closing/closing-stage.module.css";

export const ClosingStage = ({ closing }: { closing: ClosingView }) => {
  const { people, settings } = useView();
  const isCalling = useCalling() !== null;
  // why: the average is for after the winner, and so are the boxes.
  const shown = isCalling ? { ...closing, average: null, canOpen: false } : closing;
  return (
    <section className={styles.closing}>
      {!isCalling && <Grains kind="rain" />}
      <div className={styles.head}>
        <Winner />
        <TableMark closing={shown} />
      </div>
      {closing.canRate && <ReviewCard closing={closing} />}
      <PrizeBoxes closing={shown} />
      <div className={cx(styles.standing, isCalling && styles.held)}>
        <ScoreLabel title="النقاط" subtitle="ترتيب السهرة" />
        <Button isWide onClick={() => void shareScores(people, settings)}>
          <Icon name="share" />
          شارك النتائج صورة
        </Button>
      </div>
    </section>
  );
};
