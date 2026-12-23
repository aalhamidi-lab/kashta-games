import type { TurnView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { useRating } from "#web/stage/talk/use-rating.ts";
import { Button } from "#web/ui/button.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/talk/rating-part.module.css";

const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const RatingPart = ({ turn }: { turn: TurnView }) => {
  const { mode, value, choose, raters } = useRating(turn);
  return (
    <>
      <p className={styles.note}>
        {
          {
            mine: value === null ? "عطه تقييمك من ١٠" : `عطيته ${arabicNumber(value)}، وتقدر تغيّرها لين يخلص الوقت`,
            table: "اتفقوا على تقييم من ١٠ واضغطه",
            watch: "ننتظر تقييم الربع",
          }[mode]
        }
      </p>
      {mode !== "watch" && (
        <div className={styles.grid} role="group" aria-label="التقييم">
          {VALUES.map(rating => (
            <Button
              key={rating}
              className={styles.value}
              tone={value === rating ? "ink" : "salt"}
              aria-pressed={value === rating}
              onClick={() => choose(rating)}
            >
              {arabicNumber(rating)}
            </Button>
          ))}
        </div>
      )}
      {raters.length > 0 && (
        <ul className={styles.faces} aria-label="المقيّمين">
          {raters.map(({ id, face, name, hasRated }) => (
            <li key={id} className={hasRated ? undefined : styles.pending}>
              <Face face={face} size={40} />
              <span className="hiddenText">{hasRated ? `${name} قيّم` : `ننتظر ${name}`}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
