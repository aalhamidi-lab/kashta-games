import type { ReactNode } from "react";

import { DIAL_ZONES } from "#game/index.ts";
import { inLanes } from "#web/stage/dial/lanes.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/dial/gauge.module.css";

interface GaugeProps {
  from: string;
  to: string;
  target: number | null;
  aims?: Record<string, number>;
  children?: ReactNode;
}

const WIDEST_FIRST = [...DIAL_ZONES].reverse();

// what: a strip between two ends. Whoever may see it finds the star on it, and at the end everyone's needle.
export const Gauge = ({ from, to, target, aims = {}, children }: GaugeProps) => {
  const { people } = useView();
  const needles = inLanes(aims);
  const lanes = Math.max(0, ...needles.map(({ lane }) => lane + 1));
  return (
    <div className={styles.gauge}>
      {lanes > 0 && (
        <ul className={styles.needles} style={{ "--lanes": lanes }} aria-label="إبر الربع">
          {needles.map(({ person, place, lane }) => {
            const who = people.find(({ id }) => id === person);
            return (
              <li key={person} style={{ "--place": `${place}%`, "--lane": lane }}>
                <Face face={who?.face ?? 0} />
                <span className="hiddenText">{who?.name}</span>
              </li>
            );
          })}
        </ul>
      )}
      <div className={styles.strip}>
        <div className={styles.inner}>
          {target !== null &&
            WIDEST_FIRST.map(({ within, points }) => (
              <span
                key={points}
                className={styles.zone}
                data-points={points}
                style={{ "--place": `${target - within}%`, "--wide": `${within * 2}%` }}
              />
            ))}
          {target !== null && (
            <svg
              className={styles.star}
              viewBox="0 0 40 40"
              role="img"
              aria-label="النجمة"
              style={{ "--place": `${target}%` }}
            >
              <path d="M20 3l5.200 10.800L37 15.500l-8.500 8.300 2 11.700L20 30l-10.500 5.500 2-11.700L3 15.500l11.800-1.700z" />
            </svg>
          )}
        </div>
        {children}
      </div>
      <p className={styles.ends}>
        <span>{from}</span>
        <span>{to}</span>
      </p>
    </div>
  );
};
