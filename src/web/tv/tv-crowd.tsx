import { scoreText } from "#web/copy/arabic.ts";
import type { Standing } from "#web/stage/results/standings.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-lobby.module.css";

const FEW = 8;

export const TvCrowd = ({ crowd }: { crowd: Standing[] }) => {
  const hasPoints = crowd.some(({ person }) => person.points > 0);
  return (
    <ul className={cx(styles.crowd, crowd.length > FEW && styles.packed)} aria-label="اللاعبين">
      {crowd.map(({ person: { id, name, face, points, hasPhone, isHere } }) => (
        <li key={id} className={styles.one}>
          <Face face={face} isAway={hasPhone && !isHere} />
          <span className={styles.name}>{name}</span>
          {hasPoints && <span className={styles.points}>{scoreText(points)}</span>}
        </li>
      ))}
    </ul>
  );
};
