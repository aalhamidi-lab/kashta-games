import { signed } from "#web/stage/awards.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/verdict.module.css";

interface VerdictCardProps {
  words: VerdictWords;
  points: number;
  isVerse?: boolean;
  reference?: string;
}

export const VerdictCard = ({
  words: { mood, title, detail },
  points,
  isVerse = false,
  reference = "",
}: VerdictCardProps) => {
  // why: no clowning beside a verse.
  const picture = isVerse ? "segment-verse" : (`mascot-${mood}` as const);
  useVerdictSound(mood);
  return (
    <div role="status" className={cx(styles.verdict, styles[mood])}>
      <Art name={picture} className={styles.mascot} />
      <div className={styles.words}>
        <p className={styles.title}>{title}</p>
        <p className={styles.detail}>{detail}</p>
      </div>
      {points > 0 && (
        <p className={styles.badge}>
          <Art name="badge" />
          <span>{signed(points)}</span>
        </p>
      )}
      {reference !== "" && (
        <p className={styles.reference}>
          <Scripture text={reference} />
        </p>
      )}
    </div>
  );
};
