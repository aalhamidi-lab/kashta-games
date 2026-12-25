import type { ClosingView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { useBox } from "#web/stage/closing/use-box.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/closing/prize-boxes.module.css";

const callOf = ({ box, canOpen }: ClosingView) => {
  if (box !== null) return "وهذا اللي في الصناديق الثانية";
  return canOpen ? "اختر صندوق من الثلاثة!" : "ننتظر الفايز يختار صندوقه";
};

// why: the chosen box opens first, and the other two a moment later so the table sees what was missed.
export const PrizeBoxes = ({ closing }: { closing: ClosingView }) => {
  const { boxes, box, canOpen } = closing;
  const { shaking, open } = useBox(closing);
  return (
    <section className={styles.prizes} aria-label="صناديق الجائزة">
      <p className={styles.call}>{callOf(closing)}</p>
      <div className={styles.row}>
        {boxes.map((prize, place) => {
          const isChosen = box === place;
          const isOpen = prize !== null;
          return (
            <button
              // oxlint-disable-next-line react/no-array-index-key -- why: the boxes have no name but their place.
              key={place}
              type="button"
              className={cx(
                styles.box,
                shaking === place && styles.shaking,
                isOpen && styles.open,
                isChosen && styles.chosen,
                isOpen && !isChosen && styles.missed
              )}
              disabled={!canOpen || shaking !== null}
              aria-label={isOpen ? prize : `الصندوق ${arabicNumber(place + 1)}`}
              onClick={() => void open(place)}
            >
              <Art name="box-lid" className={styles.lid} />
              <Art name="box-body" className={styles.body} />
              {isOpen && <span className={styles.prize}>{prize}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
};
