import type { RecallView } from "#game/index.ts";
import { counted, PICTURE_NOUN } from "#web/copy/arabic.ts";
import { partsOf } from "#web/stage/recall/sight.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-recall.module.css";

const orderFor = ({ step, isRevealed, count }: RecallView) => {
  if (step === "looking") return `ركّز في ${counted(count, PICTURE_NOUN)} قبل ما تختفي`;
  return isRevealed ? "هذي اللي طلعت" : "وش الصور اللي شفتها؟";
};

// what: the pictures to remember, large, and then all of them in two rows, with those that had shown marked at the end.
export const TvRecall = ({ ask }: { ask: RecallView }) => {
  const { step, looked, options, seen, topic } = ask;
  const isLooking = step === "looking";
  const items = isLooking ? looked : options;
  return (
    <>
      <h2 className={styles.order}>{`${topic}: ${orderFor(ask)}`}</h2>
      <ul
        className={cx(styles.pictures, isLooking && styles.looked)}
        style={{ "--in-row": Math.ceil(items.length / 2) }}
        aria-label="الصور"
      >
        {items.map((item, place) => {
          const { picture, name } = partsOf(item);
          const isSeen = seen?.includes(place) ?? null;
          return (
            <li key={item} className={cx(styles.one, isSeen === true && styles.seen, isSeen === false && styles.dim)}>
              <span className={styles.picture} aria-hidden="true">
                {picture}
              </span>
              <span className={styles.name}>{name}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
};
