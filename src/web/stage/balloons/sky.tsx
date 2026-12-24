import type { BalloonsView } from "#game/index.ts";
import { FlyingBalloon } from "#web/stage/balloons/flying-balloon.tsx";
import type { Outcome } from "#web/stage/balloons/use-pops.ts";
import { useCountPassed } from "#web/table/use-clock.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/balloons/sky.module.css";

interface SkyProps {
  ask: BalloonsView;
  outcomeOf?: (place: number) => Outcome | null;
  onPop?: ((place: number) => void) | undefined;
}

// what: the balloons that are in the air right now. Without onPop they can only be watched.
export const Sky = ({ ask: { balloons, opensAt, flight }, outcomeOf, onPop }: SkyProps) => {
  const launched = useCountPassed(balloons.map(({ after }) => opensAt + after));
  const flown = useCountPassed(balloons.map(({ after }) => opensAt + after + flight));
  const sky = balloons.map(({ word, lane, after }, place) => ({
    word,
    lane,
    place,
    launchedAt: opensAt + after,
    row: balloons.slice(0, place).filter(earlier => earlier.lane === lane).length,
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
            flight={flight}
            outcome={outcomeOf?.(balloon.place) ?? null}
            onPop={onPop && (() => onPop(balloon.place))}
          />
        ))}
      </div>
    </div>
  );
};
