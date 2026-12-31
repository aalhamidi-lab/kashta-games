import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { signed } from "#web/stage/awards.ts";
import { isWinner, type Standing } from "#web/stage/results/standings.ts";
import { Art } from "#web/ui/art.tsx";
import { PersonMark } from "#web/ui/person-mark.tsx";
import { useCounted } from "#web/ui/use-counted.ts";

import styles from "#web/tv/tv-side.module.css";

interface TvStandingRowProps {
  standing: Standing;
  hasPoints: boolean;
  isPlain: boolean;
}

export const TvStandingRow = ({ standing, hasPoints, isPlain }: TvStandingRowProps) => {
  const { person, place } = standing;
  const { id, name, face, points, held, hasPhone, isHere } = person;
  const counted = useCounted(points);
  return (
    <li className={styles.row} data-row={id}>
      {hasPoints && place !== null && <span className={styles.place}>{arabicNumber(place)}</span>}
      <span className={styles.face}>
        {isWinner(standing) && <Art name="crown" className={styles.crown} />}
        <PersonMark name={name} face={face} isPlain={isPlain} isAway={hasPhone && !isHere} />
      </span>
      <span className={styles.name}>{name}</span>
      {held > 0 && <span className={styles.wait}>{signed(held)}</span>}
      {hasPoints && <span className={styles.points}>{scoreText(counted)}</span>}
    </li>
  );
};
