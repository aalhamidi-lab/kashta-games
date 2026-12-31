import { isScored, type RoundView } from "#game/index.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { AgainLevel } from "#web/host/again-level.tsx";
import { isSacred } from "#web/stage/closing/review-steps.ts";
import { LapDone } from "#web/stage/results/lap-done.tsx";
import { endWords } from "#web/stage/results/round-words.ts";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { Shared } from "#web/stage/results/shared.tsx";
import { Twins } from "#web/stage/results/twins.tsx";
import { NOBODY, twinsToShow } from "#web/stage/same/same-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";
import { Grains } from "#web/ui/grains.tsx";

import styles from "#web/stage/results/round-results.module.css";

// why: with nobody rated, a poll was only a talk, and a list of zeros would say that everyone lost.
const isScoredNow = ({ segment }: RoundView, isWon: boolean) => isScored(segment) && (isWon || segment !== "poll");

export const RoundResults = ({ round }: { round: RoundView }) => {
  const view = useView();
  const { people, isHost } = view;
  const { title, detail, isWon, isCut } = endWords(view, round, isHost);
  const twins = round.ask.kind === "same" ? twinsToShow(round.ask, people) : NOBODY;
  const hasScores = isScoredNow(round, isWon || isCut);
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <section className={cx(styles.results, !hasScores && styles.alone)}>
      {isWon && !isSacred(round.segment) && <Grains kind="rain" />}
      <div className={styles.hero}>
        {twins.faces.length > 0 ? (
          <Twins people={twins.faces} />
        ) : (
          <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
        )}
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.detail}>{detail}</p>
        <LapDone />
        {twins.shared.length > 0 && <Shared texts={twins.shared} />}
      </div>
      <AgainLevel segment={round.segment} />
      {hasScores && (
        <ScoreLabel title="النتائج" subtitle={`بعد «${SEGMENT_NAME[round.segment]}»`} gains={round.gains} />
      )}
    </section>
  );
};
