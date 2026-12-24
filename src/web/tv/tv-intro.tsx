import type { Segment } from "#game/index.ts";
import { PLAYER_GUIDE, SEGMENT_NAME, segmentSort } from "#web/copy/segments.ts";
import { Fit } from "#web/tv/fit.tsx";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/tv/tv-intro.module.css";

export const TvIntro = ({ segment }: { segment: Segment }) => (
  <Fit>
    <section className={styles.intro}>
      <Art name={`segment-${segment}`} className={styles.art} />
      <p className={styles.sort}>{segmentSort(segment)}</p>
      <h1 className={styles.name}>{SEGMENT_NAME[segment]}</h1>
      <p className={styles.guide}>{PLAYER_GUIDE[segment]}</p>
    </section>
  </Fit>
);
