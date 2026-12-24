import type { ReactNode } from "react";

import type { Segment } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/tv/tv-head.module.css";

interface TvHeadProps {
  segment: Segment;
  title?: string;
  note: string | false;
  clock: ReactNode;
}

export const TvHead = ({ segment, title = SEGMENT_NAME[segment], note, clock }: TvHeadProps) => (
  <header className={styles.head}>
    <Art name={`segment-${segment}`} className={styles.art} />
    <h1 className={styles.name}>{title}</h1>
    {note !== false && <span className={styles.note}>{note}</span>}
    <div className={styles.clock}>{clock}</div>
  </header>
);
