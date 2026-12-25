import type { WhackView } from "#game/index.ts";
import { useCueAt } from "#web/sound/use-cue-at.ts";
import type { Outcome } from "#web/stage/hunt/use-hits.ts";
import { Call } from "#web/stage/whack/call.tsx";
import { Pot } from "#web/stage/whack/pot.tsx";
import { usePots } from "#web/stage/whack/use-pots.ts";
import { useWanted } from "#web/stage/whack/use-wanted.ts";

import styles from "#web/stage/whack/pots.module.css";

interface PotsProps {
  ask: WhackView;
  reader?: string | null;
  outcomeOf?: (place: number) => Outcome | null;
  onHit?: ((place: number) => void) | undefined;
}

// what: the pots with everyone who is up right now. Without onHit they can only be watched.
export const Pots = ({ ask, reader = null, outcomeOf, onHit }: PotsProps) => {
  const pots = usePots(ask);
  const { no, head, isNew } = useWanted(ask);
  const next = ask.signs[no + 1];
  useCueAt(next === undefined ? null : ask.opensAt + next.from, "sign");
  return (
    <div className={styles.field} role="group" aria-label="القدور">
      <div className={styles.ground}>
        {pots.map(({ pot, popup }) => (
          <Pot
            key={pot}
            no={pot}
            popup={popup}
            lasts={ask.lasts}
            outcome={popup === null ? null : (outcomeOf?.(popup.place) ?? null)}
            onHit={onHit}
          />
        ))}
        {isNew && <Call key={no} head={head} reader={reader} />}
      </div>
    </div>
  );
};
