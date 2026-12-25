import type { GlobeView, SureView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { globeWords } from "#web/stage/globe/globe-words.ts";
import { sureWords } from "#web/stage/sure/sure-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { TvWinner } from "#web/tv/tv-winner.tsx";

import styles from "#web/tv/tv-people.module.css";

interface TvTurnVerdictProps {
  ask: GlobeView | SureView;
  next: string | undefined;
}

// what: the end of a turn, when one phone goes around: how its player did, and who plays next.
export const TvTurnVerdict = ({ ask, next }: TvTurnVerdictProps) => {
  const { people } = useView();
  const around = { people, me: null, next };
  const { mood, title, detail } = ask.kind === "sure" ? sureWords(ask, around) : globeWords(ask, around);
  const player = people.find(({ id }) => id === ask.player);
  const points = pointsOf(ask, ask.player);
  useVerdictSound(mood);
  return (
    <div role="status" className={styles.strip}>
      {player !== undefined && points !== 0 && <TvWinner person={player} points={points} />}
      <div className={styles.turn}>
        <p className={styles.title}>{title}</p>
        {detail !== "" && <p className={styles.next}>{detail}</p>}
      </div>
    </div>
  );
};
