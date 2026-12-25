import type { GlobeView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { globeWords } from "#web/stage/globe/globe-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { TvWinner } from "#web/tv/tv-winner.tsx";

import styles from "#web/tv/tv-people.module.css";

// what: the end of a turn, when one phone goes around: how its player did, and who plays next.
export const TvTurnVerdict = ({ ask, next }: { ask: GlobeView; next: string | undefined }) => {
  const { people } = useView();
  const { mood, title, detail } = globeWords(ask, { people, me: null, next });
  const player = people.find(({ id }) => id === ask.player);
  const points = pointsOf(ask, ask.player);
  useVerdictSound(mood);
  return (
    <div role="status" className={styles.strip}>
      {player !== undefined && points > 0 && <TvWinner person={player} points={points} />}
      <div className={styles.turn}>
        <p className={styles.title}>{title}</p>
        {detail !== "" && <p className={styles.next}>{detail}</p>}
      </div>
    </div>
  );
};
