import type { GlobeView, SearchView, SureView } from "#game/index.ts";
import { pointsOf } from "#web/stage/awards.ts";
import { globeWords } from "#web/stage/globe/globe-words.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { searchVerdict } from "#web/stage/search/search-verdict.ts";
import { sureWords } from "#web/stage/sure/sure-words.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { TvWinner } from "#web/tv/tv-winner.tsx";

import styles from "#web/tv/tv-people.module.css";

interface TvTurnVerdictProps {
  ask: GlobeView | SearchView | SureView;
  next: string | undefined;
}

const wordsFor = (ask: TvTurnVerdictProps["ask"], around: Parameters<typeof globeWords>[1]) => {
  if (ask.kind === "sure") return sureWords(ask, around);
  return ask.kind === "search" ? searchVerdict(ask, around) : globeWords(ask, around);
};

// what: the end of a turn, when one phone goes around: how its player did, and who plays next.
export const TvTurnVerdict = ({ ask, next }: TvTurnVerdictProps) => {
  const { people } = useView();
  const around = { people, me: null, next };
  const { mood, title, detail } = wordsFor(ask, around);
  const player = people.find(({ id }) => id === ask.player);
  const points = pointsOf(ask, ask.player);
  useVerdictSound(mood);
  return (
    <div role="status" className={styles.strip}>
      {player !== undefined && points !== 0 && (
        <TvWinner person={player} points={points} isPlain={isWithoutFaces(ask)} />
      )}
      <div className={styles.turn}>
        <p className={styles.title}>{title}</p>
        {detail !== "" && <p className={styles.next}>{detail}</p>}
      </div>
    </div>
  );
};
