import type { BalloonsView } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/balloons/sky-topic.module.css";

// what: what to pop, and for whoever is popping how far they have come.
export const SkyTopic = ({ ask }: { ask: BalloonsView }) => {
  const { topic, canPop, points, mine, rightCount } = ask;
  const found = mine.filter(({ isRight }) => isRight).length;
  const pips = Array.from({ length: rightCount }, (_, pip) => ({ pip, isFound: pip < found }));
  return (
    <header className={styles.topic}>
      <div className={styles.words}>
        <p className={styles.label}>فقّع</p>
        <h1 className={styles.name}>{topic}</h1>
        {canPop && (
          <p className={styles.pips} role="img" aria-label={`${arabicNumber(found)} من ${arabicNumber(rightCount)}`}>
            {pips.map(({ pip, isFound }) => (
              <span key={pip} className={cx(styles.pip, isFound && styles.found)} />
            ))}
          </p>
        )}
      </div>
      {canPop && (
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
