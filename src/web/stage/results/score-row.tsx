import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { signed } from "#web/stage/awards.ts";
import type { Standing } from "#web/stage/results/standings.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/results/score-label.module.css";

interface ScoreRowProps {
  standing: Standing;
  gain: number;
}

export const ScoreRow = ({ standing: { person, place }, gain }: ScoreRowProps) => {
  const { isSolo } = useTable();
  const { me } = useView();
  const { id, name, face, points, isGone, hasPhone, isHere } = person;
  const isWinner = place === 1 && points > 0;
  return (
    <li className={cx(styles.row, isWinner && styles.winner, isGone && styles.gone)}>
      <span className={styles.place}>{place !== null && arabicNumber(place)}</span>
      <span className={styles.face}>
        {isWinner && <Art name="crown" className={styles.crown} />}
        <Face face={face} size={46} isAway={isGone || (hasPhone && !isHere)} />
      </span>
      <span className={styles.name}>
        {name}
        {id === me && !isSolo && <small>أنت</small>}
        {isGone && <small>خارج اللعبة</small>}
      </span>
      {gain > 0 && <span className={styles.gain}>{signed(gain)}</span>}
      <span className={styles.points}>{scoreText(points)}</span>
    </li>
  );
};
