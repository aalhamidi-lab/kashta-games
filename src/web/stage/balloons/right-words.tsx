import type { BalloonsView } from "#game/index.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/balloons/right-words.module.css";

// what: the sky once it is over: every right word, marked where this phone popped it, and the wrong ones it popped.
export const RightWords = ({ ask: { targets, right, mine } }: { ask: BalloonsView }) => {
  const popped = new Set(mine.map(({ target }) => target));
  const wordAt = (place: number) => targets[place]?.word ?? "";
  const good = (right ?? []).map(place => ({ word: wordAt(place), isFound: popped.has(place) }));
  const bad = mine.filter(({ isRight }) => !isRight).map(({ target }) => wordAt(target));
  return (
    <div className={styles.words}>
      <ul className={styles.list} aria-label="الكلمات الصح">
        {good.map(({ word, isFound }) => (
          <li key={word} className={cx(styles.word, isFound && styles.found)}>
            {isFound && <Icon name="check" />}
            {word}
          </li>
        ))}
      </ul>
      {bad.length > 0 && (
        <ul className={styles.list} aria-label="اللي فقّعتها غلط">
          {bad.map(word => (
            <li key={word} className={cx(styles.word, styles.wrong)}>
              <Icon name="close" />
              {word}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
