import type { ReactNode } from "react";

import { signed } from "#web/stage/awards.ts";
import { useAnswerInView } from "#web/stage/use-answer-in-view.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import type { VerdictWords } from "#web/stage/verdict-words.ts";
import { Art, type ArtName } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";
import { Scripture } from "#web/ui/scripture.tsx";

import styles from "#web/stage/verdict.module.css";

interface VerdictCardProps {
  words: VerdictWords | null;
  points: number;
  // what: the picture of a segment, where the mascot has no place.
  calm?: ArtName | null;
  reference?: string;
  names?: ReactNode;
  // what: beside is under the question on a phone held sideways, and slim leaves the height to the options.
  shape?: "beside" | "slim" | null;
}

export const VerdictCard = (props: VerdictCardProps) => {
  const { words, points, calm = null, reference = "", names = null, shape = null } = props;
  const cardRef = useAnswerInView();
  const mood = words?.mood ?? "hello";
  useVerdictSound(mood, calm !== null);
  return (
    <div
      ref={cardRef}
      role="status"
      className={cx(
        styles.verdict,
        styles[mood],
        names !== null && styles.named,
        words !== null && names !== null && styles.shared,
        shape !== null && styles[shape]
      )}
    >
      {words !== null && (
        <>
          <Art name={calm ?? `mascot-${mood}`} className={styles.mascot} />
          {mood === "cheer" && calm === null && <Grains kind="burst" className={styles.grains} />}
          <div className={styles.words}>
            <p className={styles.title}>{words.title}</p>
            {words.detail !== "" && <p className={styles.detail}>{words.detail}</p>}
          </div>
        </>
      )}
      {points !== 0 && (
        <p className={cx(styles.badge, points < 0 && styles.loss)}>
          <Art name="badge" />
          <span>{signed(points)}</span>
        </p>
      )}
      {names !== null && <div className={styles.names}>{names}</div>}
      {reference !== "" && (
        <p className={styles.reference}>
          <Scripture text={reference} />
        </p>
      )}
    </div>
  );
};
