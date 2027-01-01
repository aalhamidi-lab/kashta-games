import type { RoundView } from "#game/index.ts";
import { isSacred } from "#web/stage/closing/review-steps.ts";
import { endWords } from "#web/stage/results/round-words.ts";
import { Shared } from "#web/stage/results/shared.tsx";
import { Twins } from "#web/stage/results/twins.tsx";
import { NOBODY, twinsToShow } from "#web/stage/same/same-words.ts";
import { swingNote, swingText } from "#web/stage/sure/swing-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvGains } from "#web/tv/tv-gains.tsx";
import { TvLapDone } from "#web/tv/tv-lap-done.tsx";
import { Art } from "#web/ui/art.tsx";
import { Grains } from "#web/ui/grains.tsx";

import styles from "#web/tv/tv-results.module.css";

export const TvResults = ({ round }: { round: RoundView }) => {
  const view = useView();
  const { people } = view;
  const { title, detail, isWon, isCut } = endWords(view, round, false);
  const twins = round.ask.kind === "same" ? twinsToShow(round.ask, people) : NOBODY;
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <>
      {isWon && !isSacred(round.segment) && <Grains kind="rain" />}
      <Fit>
        <section className={styles.results}>
          {twins.faces.length > 0 ? (
            <Twins people={twins.faces} />
          ) : (
            <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
          )}
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.detail}>{detail}</p>
          {round.segment === "sure" && !isCut && <p className={styles.note}>{swingNote(round)}</p>}
          <TvLapDone />
          {twins.shared.length > 0 && <Shared texts={twins.shared} />}
          {!isCut && <TvGains gains={round.gains} storyOf={person => swingText(round, person)} />}
        </section>
      </Fit>
    </>
  );
};
