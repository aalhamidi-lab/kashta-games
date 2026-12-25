import type { BalloonsView } from "#game/index.ts";
import { FlyingBalloon } from "#web/stage/balloons/flying-balloon.tsx";
import type { Outcome } from "#web/stage/hunt/use-hits.ts";
import { useCountPassed } from "#web/table/use-clock.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/balloons/sky.module.css";

interface SkyProps {
  ask: BalloonsView;
  outcomeOf?: (place: number) => Outcome | null;
  onHit?: ((place: number) => void) | undefined;
}

// what: the balloons that are in the air right now. Without onHit they can only be watched.
export const Sky = ({ ask: { targets, opensAt, lasts }, outcomeOf, onHit }: SkyProps) => {
  const launched = useCountPassed(targets.map(({ after }) => opensAt + after));
  const flown = useCountPassed(targets.map(({ after }) => opensAt + after + lasts));
  const sky = targets.map(({ word, lane, after }, place) => ({
    word,
    lane,
    place,
    launchedAt: opensAt + after,
    row: targets.slice(0, place).filter(earlier => earlier.lane === lane).length,
  }));
  return (
    <div className={styles.sky} role="group" aria-label="البالونات">
      <div className={styles.air}>
        <Art name="cloud" className={styles.cloud} />
        <Art name="cloud" className={styles.far} />
        {sky.slice(flown, launched).map(balloon => (
          <FlyingBalloon
            key={balloon.word}
            balloon={balloon}
            flight={lasts}
            outcome={outcomeOf?.(balloon.place) ?? null}
            onPop={onHit && (() => onHit(balloon.place))}
          />
        ))}
      </div>
    </div>
  );
};
