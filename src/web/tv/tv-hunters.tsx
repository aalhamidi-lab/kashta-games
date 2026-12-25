import type { HuntView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-people.module.css";

const ONE_ROW = 9;

// what: everyone who is hitting, with the points they have so far.
export const TvHunters = ({
  ask: { done, waiting, scores },
}: {
  ask: Pick<HuntView, "done" | "waiting" | "scores">;
}) => {
  const { people } = useView();
  const playing = people
    .filter(({ id }) => done.includes(id) || waiting.includes(id))
    .map(({ id, face, name }) => ({ id, face, name, score: scores?.[id] ?? 0 }));
  return (
    <ul className={cx(styles.strip, playing.length > ONE_ROW && styles.crowded)} aria-label="اللي يلعبون">
      {playing.map(({ id, face, name, score }) => (
        <li key={id} className={styles.one}>
          <span className={styles.face}>
            <Face face={face} />
            {score > 0 && (
              <span key={score} className={styles.score}>
                {arabicNumber(score)}
              </span>
            )}
          </span>
          <span className={styles.name}>{name}</span>
        </li>
      ))}
    </ul>
  );
};
