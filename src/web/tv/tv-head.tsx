import type { ReactNode } from "react";

import type { Segment } from "#game/index.ts";
import { scoringFor } from "#web/copy/points.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-head.module.css";

interface TvHeadProps {
  segment: Segment;
  title?: string;
  // what: whoever this is about, in the place of the drawing.
  face?: number;
  note: string | false;
  clock: ReactNode;
}

export const TvHead = ({ segment, title = SEGMENT_NAME[segment], face, note, clock }: TvHeadProps) => {
  const { brief } = scoringFor(segment, useView());
  return (
    <header className={styles.head}>
      {face === undefined ? (
        <Art name={`segment-${segment}`} className={styles.art} />
      ) : (
        <span key={face} className={styles.face}>
          <Face face={face} />
        </span>
      )}
      <div className={styles.names}>
        <h1 className={styles.name}>{title}</h1>
        {brief !== "" && <p className={styles.brief}>{brief}</p>}
      </div>
      {note !== false && <span className={styles.note}>{note}</span>}
      <div className={styles.clock}>{clock}</div>
    </header>
  );
};
