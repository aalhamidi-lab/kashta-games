import type { ChoiceView, RoundKind } from "#game/index.ts";
import { TvOption } from "#web/tv/tv-option.tsx";
import { cx } from "#web/ui/cx.ts";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/tv/tv-round.module.css";

const FEW = 4;

interface TvChoiceProps {
  ask: ChoiceView;
  segment: RoundKind;
}

export const TvChoice = ({ ask, segment }: TvChoiceProps) => {
  const { category, text, options, reference } = ask;
  const isVerse = segment === "verse";
  return (
    <>
      <div className={styles.card}>
        {category !== "" && !isVerse && <p className={styles.category}>{category}</p>}
        <h2 className={styles.question}>
          <Scripture text={text} isVerse={isVerse} />
        </h2>
        {reference !== "" && (
          <p className={styles.reference}>
            <Scripture text={reference} />
          </p>
        )}
      </div>
      <ol className={cx(styles.options, options.length > FEW && styles.many)} aria-label="الخيارات">
        {options.map((option, place) => (
          <TvOption key={option} ask={ask} place={place} isVerse={isVerse} />
        ))}
      </ol>
    </>
  );
};
