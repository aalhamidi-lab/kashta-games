import type { ReactNode } from "react";

import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/tv/tv-head.module.css";

interface TvHeadProps {
  segment: Segment;
  note: string | false;
  clock: ReactNode;
}

export const TvHead = ({ segment, note, clock }: TvHeadProps) => (
  <header className={styles.head}>
    <Art name={`segment-${segment}`} className={styles.art} />
    <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
    {note !== false && <span className={styles.note}>{note}</span>}
    <div className={styles.clock}>{clock}</div>
  </header>
);
