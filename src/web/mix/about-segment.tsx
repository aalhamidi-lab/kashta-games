import { useState } from "react";

import type { Segment } from "#game/index.ts";
import { eveningGuideFor } from "#web/copy/guide.ts";
import { eveningScoring } from "#web/copy/points.ts";
import { GROUP_NAME, groupOf, SEGMENT_NAME, SEGMENT_TEASER } from "#web/copy/segments.ts";
import { lookOf } from "#web/looks/look-of.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { PointRules } from "#web/ui/point-rules.tsx";
import { Sheet } from "#web/ui/sheet.tsx";
import { Steps } from "#web/ui/steps.tsx";

import styles from "#web/mix/about-segment.module.css";

interface AboutSegmentProps {
  segment: Segment;
  onClose: () => void;
}

// what: a segment in short for a host who has never played it: what it is, how it goes and how it looks.
export const AboutSegment = ({ segment, onClose }: AboutSegmentProps) => {
  const { isSolo } = useTable();
  const { isHost } = useView();
  // why: the pictures are not kept for a phone without a connection, and the words are enough there.
  const [isMissing, setIsMissing] = useState(false);
  const look = lookOf(segment);
  const name = SEGMENT_NAME[segment];
  const { rules } = eveningScoring(segment, isSolo);
  return (
    <Sheet title={name} onClose={onClose}>
      <div className={styles.about}>
        <div className={styles.words}>
          <p className={styles.group}>{GROUP_NAME[groupOf(segment)]}</p>
          <p className={styles.teaser}>{SEGMENT_TEASER[segment]}</p>
          <h3>طريقتها</h3>
          <Steps guide={eveningGuideFor(segment, isSolo, isHost)} />
          {rules.length > 0 && <h3>النقاط</h3>}
          <PointRules rules={rules} className={styles.points} />
        </div>
        {look !== null && !isMissing && (
          <figure className={styles.figure}>
            <img
              className={styles.look}
              src={look}
              width={390}
              height={600}
              alt={`صورة من داخل «${name}»`}
              onError={() => setIsMissing(true)}
            />
            {isSolo && <figcaption>كذا شكلها إذا كان لكل واحد جواله</figcaption>}
          </figure>
        )}
      </div>
    </Sheet>
  );
};
