import { useState } from "react";

import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { MixSheet } from "#web/mix/mix-sheet.tsx";
import { MixStrip } from "#web/mix/mix-strip.tsx";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/mix/mix-card.module.css";

// what: the evening as it is planned, for everyone who waits, and for the host the way to plan it.
export const MixCard = () => {
  const { plan, isHost } = useView();
  const [isOpen, setIsOpen] = useState(false);
  const { done, rest } = plan;
  if (!isHost && rest.length === 0) return null;
  return (
    <div className={styles.card}>
      {isHost && <MixStrip onOpen={() => setIsOpen(true)} />}
      {rest.length > 0 && (
        <ol className={styles.list} aria-label="فقرات لمّتكم">
          {[...new Set(done)].map(segment => (
            <li key={segment} className={cx(styles.one, styles.done)}>
              {SEGMENT_NAME[segment]}
            </li>
          ))}
          {rest.map(segment => (
            <li key={segment} className={styles.one}>
              {SEGMENT_NAME[segment]}
            </li>
          ))}
        </ol>
      )}
      {isOpen && <MixSheet onClose={() => setIsOpen(false)} />}
    </div>
  );
};
