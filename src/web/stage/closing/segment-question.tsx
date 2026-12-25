import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";

import styles from "#web/stage/closing/review-card.module.css";

interface SegmentQuestionProps {
  question: string;
  segments: Segment[];
  chosen: Segment | null | undefined;
  onChoose: (segment: Segment | null) => void;
}

// what: one segment out of those that were played this evening, or none.
export const SegmentQuestion = ({ question, segments, chosen, onChoose }: SegmentQuestionProps) => (
  <>
    <h2 className={styles.question}>{question}</h2>
    <Chips
      label={question}
      isLabelHidden
      chips={segments.map(segment => ({
        key: segment,
        label: SEGMENT_NAME[segment],
        isOn: chosen === segment,
        onPress: () => onChoose(segment),
      }))}
    />
    <Button tone="plain" size="small" onClick={() => onChoose(null)}>
      تخطّى
    </Button>
  </>
);
