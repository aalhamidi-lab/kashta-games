import type { ClosingView } from "#game/index.ts";
import { shareScores } from "#web/poster/share-scores.ts";
import { PrizeBoxes } from "#web/stage/closing/prize-boxes.tsx";
import { ReviewCard } from "#web/stage/closing/review-card.tsx";
import { TableMark } from "#web/stage/closing/table-mark.tsx";
import { Winner } from "#web/stage/closing/winner.tsx";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Grains } from "#web/ui/grains.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/closing/closing-stage.module.css";

export const ClosingStage = ({ closing }: { closing: ClosingView }) => {
  const { people, settings } = useView();
  return (
    <section className={styles.closing}>
      <Grains kind="rain" />
      <div className={styles.head}>
        <Winner />
        <TableMark closing={closing} />
      </div>
      {closing.canRate && <ReviewCard closing={closing} />}
      <PrizeBoxes key={closing.id} closing={closing} />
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
