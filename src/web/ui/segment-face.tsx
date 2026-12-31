import { isScored, PLAYABLE, type Segment } from "#game/index.ts";
import { isNewSegment } from "#web/copy/releases.ts";
import { SEGMENT_NAME, SEGMENT_TEASER, UNSCORED } from "#web/copy/segments.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/ui/segment-card.module.css";

export const SegmentFace = ({ segment, mark = null }: { segment: Segment; mark?: string | null }) => (
  <>
    <Art name={`segment-${segment}`} className={styles.art} />
    <span className={styles.words}>
      <strong className={styles.name}>{SEGMENT_NAME[segment]}</strong>
      <span className={styles.teaser}>{SEGMENT_TEASER[segment]}</span>
      {PLAYABLE.includes(segment) && !isScored(segment) && <span className={styles.tag}>{UNSCORED}</span>}
    </span>
    {mark !== null && <span className={styles.mark}>{mark}</span>}
    {mark === null && isNewSegment(segment) && <span className={styles.fresh}>جديدة</span>}
  </>
);
