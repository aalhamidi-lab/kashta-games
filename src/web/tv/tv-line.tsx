import type { LineView } from "#game/index.ts";
import { Tiles } from "#web/stage/line/tiles.tsx";
import { numbered } from "#web/stage/line/use-arrange.ts";

import styles from "#web/tv/tv-round.module.css";

export const TvLine = ({ ask: { tiles, halves, poet } }: { ask: LineView }) =>
  halves === null ? (
    <Tiles tiles={numbered(tiles)} />
  ) : (
    <div className={styles.card}>
      <p className={styles.verse}>
        {halves[0]}
        <br />
        {halves[1]}
      </p>
      {poet !== "" && <p className={styles.poet}>{poet}</p>}
    </div>
  );
