import type { PersonView } from "#game/index.ts";
import { signed } from "#web/stage/awards.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-people.module.css";

interface TvWinnerProps {
  person: Pick<PersonView, "name" | "face">;
  points: number;
}

export const TvWinner = ({ person: { name, face }, points }: TvWinnerProps) => (
  <div className={styles.one}>
    <span className={styles.face}>
      <Face face={face} />
      <span className={cx(styles.gain, points < 0 && styles.loss)}>{signed(points)}</span>
    </span>
    <span className={styles.name}>{name}</span>
  </div>
);
