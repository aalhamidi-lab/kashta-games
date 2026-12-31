import type { ClueView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
import { prophetName } from "#web/stage/clue/prophet-name.ts";
import { TvOption } from "#web/tv/tv-option.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-round.module.css";

export const TvClue = ({ ask }: { ask: ClueView }) => {
  const { clues, total, options, reference, worth } = ask;
  const name = prophetName(ask);
  return (
    <>
      <div className={styles.card}>
        {name === null ? (
          <p className={styles.category}>
            {`التلميح ${arabicNumber(clues.length)} من ${arabicNumber(total)}، والحين يسوى ${counted(worth, POINTS)}`}
          </p>
        ) : (
          <h2 className={styles.question}>{name}</h2>
        )}
        <ol className={cx(styles.clues, name !== null && styles.paired)} aria-label="التلميحات">
          {clues.map((clue, place) => (
            <li key={clue} className={cx(place === clues.length - 1 && name === null && styles.newest)}>
              {clue}
            </li>
          ))}
        </ol>
        {reference !== "" && <p className={styles.reference}>{reference}</p>}
      </div>
      <ol className={cx(styles.options, styles.names)} aria-label="الخيارات">
        {options.map((option, place) => (
          <TvOption key={option} ask={ask} place={place} isVerse={false} />
        ))}
      </ol>
    </>
  );
};
