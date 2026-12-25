import type { Segment } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/owner/top-three.module.css";

interface TopThreeProps {
  title: string;
  // what: what stands there until somebody has played or answered.
  empty: string;
  entries: { segment: Segment; value: string }[];
}

export const TopThree = ({ title, empty, entries }: TopThreeProps) => (
  <section aria-label={title} className={styles.panel}>
    <h2>{title}</h2>
    {entries.length === 0 ? (
      <p className={styles.empty}>{empty}</p>
    ) : (
      <ol>
        {entries.map(({ segment, value }, place) => (
          <li key={segment} className={styles.row}>
            <span className={styles.place}>{arabicNumber(place + 1)}</span>
            <Art name={`segment-${segment}`} className={styles.art} />
            <strong>{SEGMENT_NAME[segment]}</strong>
            <span className={styles.value}>{value}</span>
          </li>
        ))}
      </ol>
    )}
  </section>
);
