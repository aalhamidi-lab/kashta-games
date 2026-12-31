import type { ReactNode } from "react";

import { cutWords } from "#web/copy/laps.ts";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvGains } from "#web/tv/tv-gains.tsx";
import { TvLapDone } from "#web/tv/tv-lap-done.tsx";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/tv/tv-results.module.css";

interface TvPartyEndProps {
  title: string;
  details: string[];
  gains: Record<string, number>;
  children?: ReactNode;
}

export const TvPartyEnd = ({ title, details, gains, children }: TvPartyEndProps) => {
  const cut = cutWords(useView());
  const isWon = cut === null && Object.keys(gains).length > 0;
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <Fit>
      <section className={styles.results}>
        <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
        <h1 className={styles.title}>{cut?.title ?? title}</h1>
        {(cut === null ? details : [cut.detail]).map(detail => (
          <p key={detail} className={styles.detail}>
            {detail}
          </p>
        ))}
        <TvLapDone />
        {children}
        {cut === null && <TvGains gains={gains} />}
      </section>
    </Fit>
  );
};
