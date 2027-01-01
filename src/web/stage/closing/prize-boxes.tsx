import type { ClosingView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { boxCall, OPENING_CALL } from "#web/copy/closing.ts";
import { BoxCall } from "#web/stage/closing/box-call.tsx";
import { useBox } from "#web/stage/closing/use-box.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/closing/prize-boxes.module.css";

// why: the chosen box opens first, and the other two a moment later so the table sees what was missed.
export const PrizeBoxes = ({ closing }: { closing: ClosingView }) => {
  const { boxes, box, canOpen } = closing;
  const { shaking, isOpening, isOpen: areOpen, open, rowRef } = useBox(closing);
  const { people, me } = useView();
  return (
    <section className={styles.prizes} aria-label="صناديق الجائزة">
      <BoxCall
        text={isOpening ? OPENING_CALL : boxCall(closing, people, me)}
        canChoose={canOpen && shaking === null}
        rowRef={rowRef}
      />
      <div ref={rowRef} className={styles.row}>
        {boxes.map((prize, place) => {
          const isChosen = box === place;
          const isOpen = areOpen && prize !== null;
          return (
            <button
              // oxlint-disable-next-line react/no-array-index-key -- why: the boxes have no name but their place.
              key={place}
              type="button"
              className={cx(
                styles.box,
                shaking !== null && (shaking === place ? styles.shaking : styles.waiting),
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
