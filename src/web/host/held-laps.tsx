import { isLapOn, leftText } from "#web/copy/laps.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/ui/link-strip.module.css";

export const HeldLaps = ({ onDone }: { onDone: () => void }) => {
  const view = useView();
  const act = useAct();
  return view.laps
    .filter(lap => !isLapOn(view, lap))
    .map(lap => (
      <button
        key={lap.segment}
        type="button"
        className={styles.strip}
        onClick={() => {
          void act({ type: "resume", segment: lap.segment });
          onDone();
        }}
      >
        <Icon name="trophy" />
        <strong>{`كمّلوا «${SEGMENT_NAME[lap.segment]}»`}</strong>
        <span>{`${leftText(lap)}، ونقاطها محفوظة`}</span>
      </button>
    ));
};
