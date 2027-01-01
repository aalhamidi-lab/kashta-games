import { signed } from "#web/stage/awards.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/tv/tv-results.module.css";

const MOST_SHOWN = 8;

interface TvGainsProps {
  gains: Record<string, number>;
  storyOf?: (person: string) => string | null;
}

export const TvGains = ({ gains, storyOf }: TvGainsProps) => {
  const { people } = useView();
  const shown = people
    .map(({ id, name, face }) => ({ id, name, face, gain: gains[id] ?? 0 }))
    .filter(({ gain }) => gain > 0)
    .sort((a, b) => b.gain - a.gain);
  // why: whoever shares the first place is a winner too, and nobody of them is left out for lack of room.
  const winners = shown.filter(({ gain }) => gain === shown[0]?.gain).length;
  return (
    <ul className={styles.gains} aria-label="نقاط الجولة">
      {shown.slice(0, Math.max(MOST_SHOWN, winners)).map(({ id, name, face, gain }) => (
        <li key={id} className={styles.one}>
          <Face face={face} />
          <span className={styles.name}>
            <span>{name}</span>
            {storyOf !== undefined && <small>{storyOf(id)}</small>}
          </span>
          <span className={styles.gain}>{signed(gain)}</span>
        </li>
      ))}
    </ul>
  );
};
