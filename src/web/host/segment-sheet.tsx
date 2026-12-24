import type { Segment } from "#game/index.ts";
import { GROUP_NOTE, GROUP_SEGMENTS, GROUPS, SEGMENT_NAME } from "#web/copy/segments.ts";
import { SegmentChoice } from "#web/host/segment-choice.tsx";
import { useChooseSegment } from "#web/host/use-choose-segment.ts";
import { Button } from "#web/ui/button.tsx";
import { GroupHead } from "#web/ui/group-head.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/host/segment-sheet.module.css";
import cards from "#web/ui/segment-card.module.css";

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
  const choices = (segments: readonly Segment[]) => (
    <ul className={cards.list}>
      {segments.map(segment => (
        <SegmentChoice key={segment} segment={segment} isCurrent={segment === current} onChoose={choose} />
      ))}
    </ul>
  );
  return (
    <Sheet title="اختر الفقرة" onClose={onClose}>
      {GROUPS.map(group => (
        <section key={group} className={styles.group}>
          <GroupHead group={group} note={GROUP_NOTE[group]} />
          {choices(GROUP_SEGMENTS[group])}
        </section>
      ))}
      {choices(["idle"])}
    </Sheet>
  );
};
