import type { LandView } from "#game/index.ts";
import { shapeOf } from "#web/stage/land/shape-of.ts";
import { Tiles } from "#web/stage/line/tiles.tsx";
import { numbered } from "#web/stage/line/use-arrange.ts";

import styles from "#web/tv/tv-round.module.css";

export const TvLand = ({ ask: { tiles, hint, lengths, place } }: { ask: LandView }) => (
  <>
    <div className={styles.card}>
      {place !== null && <p className={styles.place}>{place}</p>}
      <h2 className={styles.question}>{hint}</h2>
      {place === null && <p className={styles.poet}>{shapeOf(lengths)}</p>}
    </div>
    {place === null && <Tiles tiles={numbered(tiles)} label="حروف المكان" />}
  </>
);
