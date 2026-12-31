import { useState } from "react";

import type { Segment } from "#game/index.ts";
import { markText } from "#web/copy/laps.ts";
import { GROUP_NOTE, groupsWithout, SEGMENT_NAME } from "#web/copy/segments.ts";
import { CutSheet } from "#web/host/cut-sheet.tsx";
import { HeldLaps } from "#web/host/held-laps.tsx";
import { SegmentChoice } from "#web/host/segment-choice.tsx";
import { useChooseSegment } from "#web/host/use-choose-segment.ts";
import { MixSheet } from "#web/mix/mix-sheet.tsx";
import { MixStrip } from "#web/mix/mix-strip.tsx";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { GroupHead } from "#web/ui/group-head.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/host/segment-sheet.module.css";
import cards from "#web/ui/segment-card.module.css";

export const SegmentSheet = ({ onClose }: { onClose: () => void }) => {
  const { laps } = useView();
  const [isMixing, setIsMixing] = useState(false);
  const { current, removed, asking, leaving, stay, choose, confirm, cancel } = useChooseSegment(onClose);
  if (isMixing) return <MixSheet onClose={onClose} />;
  if (leaving !== null) return <CutSheet command={leaving} onStay={stay} onGone={onClose} />;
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
  const marks = (segment: Segment) => {
    const lap = laps.find(one => one.segment === segment);
    return lap === undefined ? null : markText(lap);
  };
  const choices = (segments: readonly Segment[]) => (
    <ul className={cards.list}>
      {segments.map(segment => (
        <SegmentChoice
          key={segment}
          segment={segment}
          isCurrent={segment === current}
          mark={marks(segment)}
          onChoose={choose}
        />
      ))}
    </ul>
  );
  return (
    <Sheet title="اختر الفقرة" onClose={onClose}>
      <HeldLaps onDone={onClose} />
      <MixStrip onOpen={() => setIsMixing(true)} />
      {groupsWithout(removed).map(({ group, segments }) => (
        <section key={group} className={styles.group}>
          <GroupHead group={group} note={GROUP_NOTE[group]} />
          {choices(segments)}
        </section>
      ))}
      {choices(["idle"])}
    </Sheet>
  );
};
