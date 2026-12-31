import type { PersonView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { signed } from "#web/stage/awards.ts";
import { cx } from "#web/ui/cx.ts";
import { PersonMark } from "#web/ui/person-mark.tsx";

import styles from "#web/tv/tv-people.module.css";

interface TvWinnerProps {
  person: Pick<PersonView, "name" | "face">;
  // what: null while the room still waits for the result, and the stake stands in its place.
  points: number | null;
  stake?: number;
  isPlain?: boolean;
}

export const TvWinner = ({ person: { name, face }, points, stake = 0, isPlain = false }: TvWinnerProps) => (
  <div className={styles.one}>
    <span className={styles.face}>
      <PersonMark name={name} face={face} isPlain={isPlain} />
      {points === null ? (
        <span className={cx(styles.gain, styles.stake)}>{arabicNumber(stake)}</span>
      ) : (
        <span key="out" className={cx(styles.gain, points < 0 && styles.loss)}>
          {signed(points)}
        </span>
      )}
    </span>
    <span className={styles.name}>{name}</span>
  </div>
);
