import type { Segment } from "#game/index.ts";
import { roomGuideFor } from "#web/copy/guide.ts";
import { SEGMENT_NAME, segmentSort } from "#web/copy/segments.ts";
import { GuideText } from "#web/room/guide-text.tsx";
import { isSacred } from "#web/stage/closing/review-steps.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-intro.module.css";

export const TvIntro = ({ segment }: { segment: Segment }) => (
  <Fit>
    <section className={styles.intro}>
      <Art name={`segment-${segment}`} className={cx(styles.art, !isSacred(segment) && styles.lively)} />
      <p className={styles.sort}>{segmentSort(segment)}</p>
      <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
      <GuideText
        segment={segment}
        guide={roomGuideFor(segment, useView())}
        className={styles.guide}
        leftClass={styles.left}
      />
    </section>
  </Fit>
);
