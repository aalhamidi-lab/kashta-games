import { LEVELLED, type Segment } from "#game/index.ts";
import { roomGuideFor } from "#web/copy/guide.ts";
import { scoringFor } from "#web/copy/points.ts";
import { SEGMENT_NAME, segmentSort } from "#web/copy/segments.ts";
import { GuideText } from "#web/room/guide-text.tsx";
import { isSacred } from "#web/stage/closing/review-steps.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvLevel } from "#web/tv/tv-level.tsx";
import { TvLook } from "#web/tv/tv-look.tsx";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { PointRules } from "#web/ui/point-rules.tsx";

import styles from "#web/tv/tv-intro.module.css";

// what: how a segment goes, with what the phones will show beside it, so nobody meets it for the first time in play.
export const TvIntro = ({ segment }: { segment: Segment }) => (
  <Fit>
    <section className={styles.intro}>
      <div className={styles.words}>
        <div className={styles.head}>
          <Art name={`segment-${segment}`} className={cx(styles.art, !isSacred(segment) && styles.lively)} />
          <div className={styles.names}>
            <p className={styles.sort}>{segmentSort(segment)}</p>
            {LEVELLED.includes(segment) && <TvLevel />}
            <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
          </div>
        </div>
        <PointRules rules={scoringFor(segment, useView()).rules} className={styles.points} />
        <GuideText
          segment={segment}
          guide={roomGuideFor(segment, useView())}
          className={styles.guide}
          leftClass={styles.left}
        />
      </div>
      <TvLook segment={segment} />
    </section>
  </Fit>
);
