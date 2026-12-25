import type { SearchView } from "#game/index.ts";
import { wordColor } from "#web/stage/search/word-color.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/search/search-words.module.css";

interface SearchWordsProps {
  ask: SearchView;
  kept?: ReadonlyMap<number, number[]>;
}

// why: a television has found nothing itself, and at the end its words take the colours of their strokes.
const isLit = ({ mine, isRevealed, canPlay, player }: SearchView, place: number) =>
  isRevealed && !canPlay && player === null && !mine.includes(place);

// what: the words to look for. One that is found takes the colour of its stroke.
export const SearchWords = ({ ask, kept }: SearchWordsProps) => (
  <ul className={cx(styles.words, ask.isRevealed && styles.over)} aria-label="الكلمات المخفية">
    {ask.words.map((word, place) => {
      const isFound = ask.mine.includes(place) || kept?.has(place) === true;
      const look = cx(styles.word, (isFound || isLit(ask, place)) && styles.found);
      return (
        <li key={word} className={look} style={{ "--word": wordColor(place) }}>
          {word}
          {(isFound || !isLit(ask, place)) && <span className={styles.mark}>{isFound && <Icon name="check" />}</span>}
        </li>
      );
    })}
  </ul>
);
