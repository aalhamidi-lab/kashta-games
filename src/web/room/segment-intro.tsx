import type { Segment } from "#game/index.ts";
import { HOST_GUIDE, PLAYER_GUIDE, SEGMENT_NAME, segmentSort, SOLO_GUIDE } from "#web/copy/segments.ts";
import { turnsToCome } from "#web/stage/balloons/one-phone.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/room/segment-intro.module.css";

export const SegmentIntro = ({ segment }: { segment: Segment }) => {
  const { isSolo } = useTable();
  const view = useView();
  const { isHost } = view;
  const isOnOnePhone = isSolo || (segment === "balloons" && turnsToCome(view) > 0);
  const hostGuide = isOnOnePhone ? SOLO_GUIDE : HOST_GUIDE;
  return (
    <section className={styles.intro}>
      <div className={styles.hero}>
        <Art name={`segment-${segment}`} className={styles.art} />
        <p className={styles.sort}>{segmentSort(segment)}</p>
        <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
        <p className={styles.guide}>{(isHost ? hostGuide : PLAYER_GUIDE)[segment]}</p>
      </div>
    </section>
  );
};
