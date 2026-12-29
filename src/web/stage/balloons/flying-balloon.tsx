import { useState } from "react";

import { Burst } from "#web/stage/hunt/burst.tsx";
import type { Outcome } from "#web/stage/hunt/use-hits.ts";
import { useTable } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/balloons/flying-balloon.module.css";

const PAINTS = ["#ffc414", "#ff8fb8", "#fff", "#b6d936", "#ff9d4d", "#c6b2ff"] as const;
const ROWS = 3;

const longestPart = (word: string) => Math.max(...word.split(" ").map(part => part.length));

interface FlyingBalloonProps {
  balloon: { word: string; lane: number; row: number; place: number; launchedAt: number };
  flight: number;
  outcome: Outcome | null;
  onPop: (() => void) | undefined;
}

export const FlyingBalloon = ({ balloon, flight, outcome, onPop }: FlyingBalloonProps) => {
  const { word, lane, row, place, launchedAt } = balloon;
  const { now } = useTable();
  // why: a phone that opens late finds each balloon where the others see it.
  const [since] = useState(() => launchedAt - now());
  const look = {
    "--lane": lane,
    "--row": row % ROWS,
    "--letters": longestPart(word),
    "--paint": PAINTS[place % PAINTS.length],
    "--flight": `${flight}ms`,
    "--since": `${since}ms`,
  };
  const drawing = (
    <span className={styles.swinging}>
      <Art name="balloon" className={styles.shape} />
      <span className={styles.word}>{word}</span>
    </span>
  );
  return (
    <div className={cx(styles.track, outcome !== null && styles.stopped)} style={look}>
      {outcome !== null && <Burst outcome={outcome} />}
      {outcome === null && onPop === undefined && <div className={styles.balloon}>{drawing}</div>}
      {outcome === null && onPop !== undefined && (
        <button
          type="button"
          className={styles.balloon}
          data-quiet
          onPointerDown={onPop}
          onClick={({ detail }) => {
            // why: a finger has popped it on its way down, and only a keyboard clicks without one.
            if (detail === 0) onPop();
          }}
        >
          {drawing}
        </button>
      )}
    </div>
  );
};
