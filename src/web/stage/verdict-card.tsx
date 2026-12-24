import type { ReactNode } from "react";

import { signed } from "#web/stage/awards.ts";
import { useCoverage } from "#web/stage/use-coverage.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/verdict.module.css";

interface VerdictCardProps {
  words: VerdictWords | null;
  points: number;
  isVerse?: boolean;
  reference?: string;
  children?: ReactNode;
}

export const VerdictCard = ({ words, points, isVerse = false, reference = "", children }: VerdictCardProps) => {
  const cardRef = useCoverage();
  const mood = words?.mood ?? "hello";
  // why: no clowning beside a verse.
  const picture = isVerse ? "segment-verse" : (`mascot-${mood}` as const);
  useVerdictSound(mood);
  return (
    <div ref={cardRef} role="status" className={cx(styles.verdict, styles[mood])}>
      {words !== null && (
        <>
          <Art name={picture} className={styles.mascot} />
          <div className={styles.words}>
            <p className={styles.title}>{words.title}</p>
            <p className={styles.detail}>{words.detail}</p>
          </div>
        </>
      )}
      {points > 0 && (
        <p className={styles.badge}>
          <Art name="badge" />
          <span>{signed(points)}</span>
        </p>
      )}
      {children}
      {reference !== "" && (
        <p className={styles.reference}>
          <Scripture text={reference} />
        </p>
      )}
    </div>
  );
};
