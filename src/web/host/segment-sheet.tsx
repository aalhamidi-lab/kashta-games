import { SEGMENTS } from "#game/index.ts";
import { SEGMENT_NAME, SEGMENT_TEASER } from "#web/copy/segments.ts";
import { useChooseSegment } from "#web/host/use-choose-segment.ts";
import { Art } from "#web/ui/art.tsx";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/host/segment-sheet.module.css";

export const SegmentSheet = ({ onClose }: { onClose: () => void }) => {
  const { current, asking, choose, confirm, cancel } = useChooseSegment(onClose);
  if (asking !== null) {
    return (
      <Sheet title="لحظة" onClose={onClose}>
        <div className={styles.warn}>
          <p>{`فيه جولة شغالة. إذا انتقلت لـ«${SEGMENT_NAME[asking]}» تنتهي.`}</p>
          <Button tone="chili" onClick={confirm}>
            انتقل وأنهِ الجولة
          </Button>
          <Button tone="mist" onClick={cancel}>
            لا، كمّل الجولة
          </Button>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet title="اختر الفقرة" onClose={onClose}>
      <ul className={styles.list}>
        {SEGMENTS.map(segment => (
          <li key={segment} data-segment={segment}>
            <button
              type="button"
              className={cx(styles.card, segment === current && styles.current)}
              aria-pressed={segment === current}
              onClick={() => choose(segment)}
            >
              <Art name={`segment-${segment}`} className={styles.art} />
              <span className={styles.name}>{SEGMENT_NAME[segment]}</span>
              <span className={styles.teaser}>{SEGMENT_TEASER[segment]}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
};
