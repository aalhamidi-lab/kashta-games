import type { ClosingView } from "#game/index.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-boxes.module.css";

// what: the three boxes for the whole room, shut until whoever won opens one from their own phone.
export const TvBoxes = ({ closing: { boxes, box } }: { closing: ClosingView }) => (
  <section className={styles.prizes} aria-label="صناديق الجائزة">
    <p className={styles.call}>{box === null ? "وش في الصندوق؟ الفايز يختار واحد" : "جائزة الفايز!"}</p>
    <ul className={styles.row}>
      {boxes.map((prize, place) => (
        <li
          // oxlint-disable-next-line react/no-array-index-key -- why: the boxes have no name but their place.
          key={place}
          className={cx(styles.box, prize !== null && styles.open, box === place && styles.chosen)}
        >
          <span className={styles.pack}>
            <Art name="box-lid" className={styles.lid} />
            <Art name="box-body" className={styles.body} />
          </span>
          {prize !== null && <span className={styles.prize}>{prize}</span>}
        </li>
      ))}
    </ul>
  </section>
);
