import type { ReactNode } from "react";

import { DIAL_ZONES } from "#game/index.ts";
import { spread } from "#web/stage/dial/spread.ts";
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
  const needles = spread(aims);
  const rows = Math.max(0, ...needles.map(({ row }) => row + 1));
  return (
    <div className={styles.gauge} data-strip="">
      {rows > 0 && (
        <div className={styles.needles} style={{ "--rows": rows }}>
          <svg className={styles.stems} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {needles.map(({ person, place, stand, row }) => (
              <path
                key={person}
                d={`M${100 - stand} ${(rows - row - 0.5) * (100 / (rows + 0.6))}L${100 - place} 100`}
              />
            ))}
          </svg>
          <ul aria-label="إبر الربع">
            {needles.map(({ person, stand, row }) => {
              const who = people.find(({ id }) => id === person);
              return (
                <li key={person} style={{ "--place": `${stand}%`, "--row": row }}>
                  <Face face={who?.face ?? 0} />
                  <span className="hiddenText">{who?.name}</span>
                </li>
              );
            })}
          </ul>
        </div>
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
