import type { BalloonsView } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { namesOf } from "#web/stage/awards.ts";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/balloons/sky-topic.module.css";

// what: what to pop, with how far they have come for whoever is popping, and whose turn it is for whoever is not.
export const SkyTopic = ({ ask }: { ask: BalloonsView }) => {
  const { topic, canPlay, points, mine, rightCount, player } = ask;
  const { people } = useView();
  const [turnOf] = namesOf(people, [player ?? ""]);
  const found = mine.filter(({ isRight }) => isRight).length;
  const pips = Array.from({ length: rightCount }, (_, pip) => ({ pip, isFound: pip < found }));
  return (
    <header className={styles.topic}>
      <div className={styles.words}>
        <p className={styles.label}>{canPlay || turnOf === undefined ? "فقّع" : `الدور على ${turnOf}`}</p>
        <h1 className={styles.name}>{topic}</h1>
        {canPlay && (
          <p className={styles.pips} role="img" aria-label={`${arabicNumber(found)} من ${arabicNumber(rightCount)}`}>
            {pips.map(({ pip, isFound }) => (
              <span key={pip} className={cx(styles.pip, isFound && styles.found)} />
            ))}
          </p>
        )}
      </div>
      {canPlay && (
        <p className={styles.score}>
          <span className={styles.label}>نقاطك</span>
          <span key={points} className={styles.points}>
            {scoreText(points)}
          </span>
        </p>
      )}
    </header>
  );
};
