import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import type { Standing } from "#web/stage/results/standings.ts";
import { Art } from "#web/ui/art.tsx";
import { PersonMark } from "#web/ui/person-mark.tsx";
import { useCounted } from "#web/ui/use-counted.ts";

import styles from "#web/tv/tv-side.module.css";

interface TvStandingRowProps {
  standing: Standing;
  hasPoints: boolean;
  isPlain: boolean;
}

export const TvStandingRow = ({ standing: { person, place }, hasPoints, isPlain }: TvStandingRowProps) => {
  const { id, name, face, points, hasPhone, isHere } = person;
  const counted = useCounted(points);
  return (
    <li className={styles.row} data-row={id}>
      {hasPoints && place !== null && <span className={styles.place}>{arabicNumber(place)}</span>}
      <span className={styles.face}>
        {hasPoints && place === 1 && <Art name="crown" className={styles.crown} />}
        <PersonMark name={name} face={face} isPlain={isPlain} isAway={hasPhone && !isHere} />
      </span>
      <span className={styles.name}>{name}</span>
      {hasPoints && <span className={styles.points}>{scoreText(counted)}</span>}
    </li>
  );
};
