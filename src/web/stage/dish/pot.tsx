import { MOST_PINCHES } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { pinchesLeft } from "#web/stage/dish/dish-words.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/dish/pot.module.css";

const PINCHES = Array.from({ length: MOST_PINCHES }, (_, place) => place + 1);
const GRAINS = ["one", "two", "three", "four", "five"] as const;

// what: the pot on the fire. Every wrong letter drops a pinch into it, and the heap of salt grows.
export const Pot = ({ pinches }: { pinches: number }) => (
  <div className={styles.box}>
    <span key={pinches} className={cx(styles.pot, pinches > 0 && styles.salted)}>
      <Art name="pot-back" className={styles.part} />
      {pinches > 0 && <span className={styles.heap} style={{ "--salt": pinches / MOST_PINCHES }} />}
      <Art name="pot-front" className={styles.part} />
      {pinches > 0 && GRAINS.map(grain => <span key={grain} className={cx(styles.grain, styles[grain])} />)}
    </span>
    <div className={styles.gauge}>
      <p className={cx(styles.left, pinches >= MOST_PINCHES - 2 && styles.close)}>{pinchesLeft(pinches)}</p>
      <div
        role="img"
        className={styles.pinches}
        aria-label={`الملح: ${arabicNumber(pinches)} من ${arabicNumber(MOST_PINCHES)}`}
      >
        {PINCHES.map(pinch => (
          <span key={pinch} className={cx(styles.pinch, pinch <= pinches && styles.in)} />
        ))}
      </div>
    </div>
  </div>
);
