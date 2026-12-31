import { PLAYABLE, type Segment } from "#game/index.ts";
import { guideFor } from "#web/copy/guide.ts";
import { stepsIn } from "#web/copy/guides.ts";
import { scoringFor } from "#web/copy/points.ts";
import { SEGMENT_NAME, segmentSort } from "#web/copy/segments.ts";
import { LevelChoice } from "#web/host/level-choice.tsx";
import { GuideText } from "#web/room/guide-text.tsx";
import { isSacred } from "#web/stage/closing/review-steps.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { PointRules } from "#web/ui/point-rules.tsx";

import styles from "#web/room/segment-intro.module.css";

// what: from this many steps on, a small phone has no room for the drawing.
const MANY_STEPS = 4;

export const SegmentIntro = ({ segment }: { segment: Segment }) => {
  const { isSolo } = useTable();
  const view = useView();
  const hasLevel = view.isHost && PLAYABLE.includes(segment);
  const guide = guideFor(segment, view, isSolo);
  const isLong = stepsIn(guide).length >= MANY_STEPS;
  return (
    <section className={cx(styles.intro, hasLevel && styles.withLevel, isLong && styles.long)}>
      <div className={styles.hero}>
        <Art name={`segment-${segment}`} className={cx(styles.art, !isSacred(segment) && styles.lively)} />
        <p className={styles.sort}>{segmentSort(segment)}</p>
        <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
        <PointRules rules={scoringFor(segment, view, isSolo).rules} className={styles.points} />
        <GuideText segment={segment} guide={guide} className={styles.guide} leftClass={styles.left} />
        {hasLevel && (
          <div className={styles.level}>
            <LevelChoice segment={segment} />
          </div>
        )}
      </div>
    </section>
  );
};
