import type { RoundView } from "#game/index.ts";
import { signed } from "#web/stage/awards.ts";
import { roundWords } from "#web/stage/results/round-words.ts";
import { Shared } from "#web/stage/results/shared.tsx";
import { Twins } from "#web/stage/results/twins.tsx";
import { NOBODY, twinsToShow } from "#web/stage/same/same-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { Art } from "#web/ui/art.tsx";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-results.module.css";

const MOST_SHOWN = 8;

export const TvResults = ({ round }: { round: RoundView }) => {
  const { people } = useView();
  const { title, detail, isWon } = roundWords(round, people, false);
  const gains = people
    .map(({ id, name, face }) => ({ id, name, face, gain: round.gains[id] ?? 0 }))
    .filter(({ gain }) => gain > 0)
    .sort((a, b) => b.gain - a.gain);
  // why: whoever shares the first place is a winner too, and nobody of them is left out for lack of room.
  const winners = gains.filter(({ gain }) => gain === gains[0]?.gain).length;
  const twins = round.ask.kind === "same" ? twinsToShow(round.ask, people) : NOBODY;
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <Fit>
      <section className={styles.results}>
        {twins.faces.length > 0 ? (
          <Twins people={twins.faces} />
        ) : (
          <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
        )}
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.detail}>{detail}</p>
        {twins.shared.length > 0 && <Shared texts={twins.shared} />}
        <ul className={styles.gains} aria-label="نقاط الجولة">
          {gains.slice(0, Math.max(MOST_SHOWN, winners)).map(({ id, name, face, gain }) => (
            <li key={id} className={styles.one}>
              <Face face={face} />
              <span className={styles.name}>{name}</span>
              <span className={styles.gain}>{signed(gain)}</span>
            </li>
          ))}
        </ul>
      </section>
    </Fit>
  );
};
