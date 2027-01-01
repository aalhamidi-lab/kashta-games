import type { ClosingView } from "#game/index.ts";
import { OPENING_CALL, screenBoxCall } from "#web/copy/closing.ts";
import { useBoxOpening } from "#web/stage/closing/use-box-opening.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-boxes.module.css";

// what: the three boxes for the whole room, shut until whoever won opens one from their own phone.
export const TvBoxes = ({ closing: { boxes, box, openedAt } }: { closing: ClosingView }) => {
  const { isOpening, isOpen } = useBoxOpening({ box, openedAt });
  const { people } = useView();
  return (
    <section className={styles.prizes} aria-label="صناديق الجائزة">
      <p className={styles.call}>{isOpening ? OPENING_CALL : screenBoxCall(isOpen, people)}</p>
      <ul className={styles.row}>
        {boxes.map((prize, place) => (
          <li
            // oxlint-disable-next-line react/no-array-index-key -- why: the boxes have no name but their place.
            key={place}
            className={cx(
              styles.box,
              isOpen && styles.open,
              box === place && styles.chosen,
              isOpening && (box === place ? styles.shaking : styles.waiting)
            )}
          >
            <span className={styles.pack}>
              <Art name="box-lid" className={styles.lid} />
              <Art name="box-body" className={styles.body} />
            </span>
            {isOpen && prize !== null && <span className={styles.prize}>{prize}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
};
