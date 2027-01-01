import type { TurnView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { useRating } from "#web/stage/talk/use-rating.ts";
import { Face } from "#web/ui/face.tsx";
import { RatingGrid } from "#web/ui/rating-grid.tsx";

import styles from "#web/stage/talk/rating-part.module.css";

export const RatingPart = ({ turn }: { turn: TurnView }) => {
  const { mode, value, choose, raters } = useRating(turn);
  return (
    <>
      <p className={styles.note}>
        {
          {
            mine: value === null ? "اختر تقييمك من ١٠" : `عطيت ${arabicNumber(value)}، وتقدر تغيّرها لين يخلص الوقت`,
            table: "اتفقوا على تقييم من ١٠ واضغطه",
            watch: "ننتظر تقييم الربع",
          }[mode]
        }
      </p>
      {mode !== "watch" && <RatingGrid value={value} onChoose={choose} />}
      {raters.length > 0 && (
        <ul className={styles.faces} aria-label="المقيّمين">
          {raters.map(({ id, face, name, hasRated }) => (
            <li key={id} className={hasRated ? undefined : styles.pending}>
              <Face face={face} size={40} />
              <span className="hiddenText">{hasRated ? `وصل تقييم ${name}` : `ننتظر ${name}`}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
