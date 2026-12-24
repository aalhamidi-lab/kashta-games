import type { ReactNode } from "react";

import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME, SEGMENT_TEASER } from "#web/copy/segments.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/owner/segments-panel.module.css";

interface SegmentRowProps {
  segment: Segment;
  children: ReactNode;
}

export const SegmentRow = ({ segment, children }: SegmentRowProps) => (
  <li className={styles.row} data-segment={segment}>
    <Art name={`segment-${segment}`} className={styles.art} />
    <span className={styles.words}>
      <strong>{SEGMENT_NAME[segment]}</strong>
      <small>{SEGMENT_TEASER[segment]}</small>
    </span>
    {children}
  </li>
);
