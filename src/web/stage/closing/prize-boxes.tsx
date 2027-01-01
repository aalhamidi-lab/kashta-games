import type { RefObject } from "react";

import type { ClosingView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { boxCall, OPENING_CALL } from "#web/copy/closing.ts";
import { useBox } from "#web/stage/closing/use-box.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/closing/prize-boxes.module.css";

interface PrizeBoxesProps {
  closing: ClosingView;
  rowRef: RefObject<HTMLDivElement | null>;
  isLed: boolean;
}

// why: the chosen box opens first, and the other two a moment later so the table sees what was missed.
export const PrizeBoxes = ({ closing, rowRef, isLed }: PrizeBoxesProps) => {
  const { boxes, box, canOpen } = closing;
  const { shaking, isOpening, isOpen: areOpen, open } = useBox(closing, rowRef);
  const { people, me } = useView();
  // why: the button that leads here says the same already.
  const call = isLed ? "صناديق الجائزة" : boxCall(closing, people, me);
  return (
    <section className={styles.prizes} aria-label="صناديق الجائزة">
      <p className={styles.call}>{isOpening ? OPENING_CALL : call}</p>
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
