import { isScored, type RoundView } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { roundWords } from "#web/stage/results/round-words.ts";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/results/round-results.module.css";

export const RoundResults = ({ round }: { round: RoundView }) => {
  const { people, isHost } = useView();
  const { title, detail, isWon } = roundWords(round, people, isHost);
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <section className={styles.results}>
      <div className={styles.hero}>
        <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.detail}>{detail}</p>
      </div>
      {isScored(round.segment) && (
        <ScoreLabel title="النتائج" subtitle={`بعد «${SEGMENT_NAME[round.segment]}»`} gains={round.gains} />
      )}
    </section>
  );
};
