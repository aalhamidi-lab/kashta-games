import type { ReactNode } from "react";

import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvGains } from "#web/tv/tv-gains.tsx";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/tv/tv-results.module.css";

interface TvPartyEndProps {
  title: string;
  details: string[];
  gains: Record<string, number>;
  children?: ReactNode;
}

export const TvPartyEnd = ({ title, details, gains, children }: TvPartyEndProps) => {
  const isWon = Object.keys(gains).length > 0;
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <Fit>
      <section className={styles.results}>
        <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
        <h1 className={styles.title}>{title}</h1>
        {details.map(detail => (
          <p key={detail} className={styles.detail}>
            {detail}
          </p>
        ))}
        {children}
        <TvGains gains={gains} />
      </section>
    </Fit>
  );
};
