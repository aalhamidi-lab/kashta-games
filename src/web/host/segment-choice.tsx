import type { Segment } from "#game/index.ts";
import { SegmentFace } from "#web/ui/segment-face.tsx";

import styles from "#web/ui/segment-card.module.css";

interface SegmentChoiceProps {
  segment: Segment;
  isCurrent: boolean;
  mark: string | null;
  onChoose: (segment: Segment) => void;
}

export const SegmentChoice = ({ segment, isCurrent, mark, onChoose }: SegmentChoiceProps) => (
  <li data-segment={segment}>
    <button type="button" className={styles.choice} aria-pressed={isCurrent} onClick={() => onChoose(segment)}>
      <SegmentFace segment={segment} mark={mark} />
    </button>
  </li>
);
