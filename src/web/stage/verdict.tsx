import type { AskView, RoundKind } from "#game/index.ts";
import { pointsOf, signed } from "#web/stage/awards.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { verdictWords } from "#web/stage/verdict-words.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/verdict.module.css";

interface VerdictProps {
  ask: AskView;
  segment: RoundKind;
  reference?: string;
}

export const Verdict = ({ ask, segment, reference = "" }: VerdictProps) => {
  const { isSolo } = useTable();
  const { people, me } = useView();
  const { mood, title, detail } = verdictWords(ask, { people, me, segment, isSolo });
  const points = pointsOf(ask, me);
  // why: no clowning beside a verse.
  const picture = segment === "verse" ? "segment-verse" : (`mascot-${mood}` as const);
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
