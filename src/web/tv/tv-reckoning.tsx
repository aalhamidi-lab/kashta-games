import type { SureView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { nobodyText } from "#web/stage/awards.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { reckoningOf } from "#web/stage/sure/reckoning.ts";
import { useReckoned } from "#web/stage/sure/use-reckoned.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { TvWinner } from "#web/tv/tv-winner.tsx";

import styles from "#web/tv/tv-people.module.css";

const MOST_SHOWN = 7;

// what: everyone with how sure they were, and then one by one what it brought them.
export const TvReckoning = ({ ask }: { ask: SureView }) => {
  const { people } = useView();
  const all = reckoningOf(ask, people);
  // why: when there is no room for everyone, those who dared the most are what the room waits for.
  const shown = all.length > MOST_SHOWN ? all.slice(1 - MOST_SHOWN) : all;
  const rest = all.length - shown.length;
  const isPlain = isWithoutFaces(ask);
  const out = useReckoned(shown.length, isPlain);
  const isWon = all.some(({ points }) => points > 0);
  useVerdictSound(isWon ? "cheer" : "oops", isPlain);
  return (
    <div role="status" className={styles.strip}>
      <p className={styles.title}>{isWon ? "النتيجة" : nobodyText(people)}</p>
      {shown.map(({ person, points, stake }, place) => (
        <TvWinner
          key={person.id}
          person={person}
          points={place < out ? points : null}
          stake={stake}
          isPlain={isPlain}
        />
      ))}
      {rest > 0 && <p className={styles.title}>{`و${arabicNumber(rest)} غيرهم`}</p>}
    </div>
  );
};
