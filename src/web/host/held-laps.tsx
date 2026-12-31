import { heldLaps, isLapOn, leftText, manyLeftText, markText } from "#web/copy/laps.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/host/held-laps.module.css";
import strips from "#web/ui/link-strip.module.css";

export const HeldLaps = ({ onDone }: { onDone: () => void }) => {
  const view = useView();
  const act = useAct();
  const laps = heldLaps(view).filter(lap => !isLapOn(view, lap));
  const [only, ...rest] = laps;
  if (only === undefined) return null;
  const resume = (segment: typeof only.segment) => {
    void act({ type: "resume", segment });
    onDone();
  };
  if (rest.length === 0) {
    return (
      <button type="button" className={strips.strip} onClick={() => resume(only.segment)}>
        <Icon name="trophy" />
        <strong>{`كمّلوا «${SEGMENT_NAME[only.segment]}»`}</strong>
        <span>{`${leftText(only)}، ونقاطها محفوظة`}</span>
      </button>
    );
  }
  return (
    <section className={styles.many}>
      <h3 className={styles.title}>{manyLeftText(laps)}</h3>
      {laps.map(lap => (
        <button key={lap.segment} type="button" className={styles.one} onClick={() => resume(lap.segment)}>
          <strong>{`كمّلوا «${SEGMENT_NAME[lap.segment]}»`}</strong>
          <span>{markText(lap)}</span>
        </button>
      ))}
    </section>
  );
};
