import type { ClosingView } from "#game/index.ts";
import { tableMarkWords } from "#web/copy/closing.ts";
import { useRevealSound } from "#web/stage/closing/use-reveal-sound.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/closing/table-mark.module.css";

// why: the average lands in a place that was kept for it, so nothing under a finger moves when the last one rates.
export const TableMark = ({ closing }: { closing: ClosingView }) => {
  const isOnePhone = useIsOnePhone();
  const { mark, title, note } = tableMarkWords(closing, isOnePhone);
  const isOut = closing.average !== null;
  useRevealSound();
  return (
    <div className={styles.strip} role="status">
      <span key={isOut ? "out" : "waiting"} className={styles.badge}>
        <Art name="badge" />
        <span>{mark}</span>
      </span>
      <div className={styles.words}>
        <p className={styles.title}>{title}</p>
        <p className={styles.note}>{note}</p>
      </div>
    </div>
  );
};
