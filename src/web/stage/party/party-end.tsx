import type { ReactNode } from "react";

import type { PartyKind } from "#game/index.ts";
import { cutWords } from "#web/copy/laps.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { AgainLevel } from "#web/host/again-level.tsx";
import { LapDone } from "#web/stage/results/lap-done.tsx";
import { ScoreLabel } from "#web/stage/results/score-label.tsx";
import { useVerdictSound } from "#web/stage/use-verdict-sound.ts";
import { useView } from "#web/table/use-table.ts";
import { Art } from "#web/ui/art.tsx";

import styles from "#web/stage/results/round-results.module.css";

interface PartyEndProps {
  segment: PartyKind;
  title: string;
  details: string[];
  gains: Record<string, number>;
  children?: ReactNode;
}

export const PartyEnd = ({ segment, title, details, gains, children }: PartyEndProps) => {
  const cut = cutWords(useView());
  const isWon = cut === null && Object.keys(gains).length > 0;
  useVerdictSound(isWon ? "win" : "hello");
  return (
    <section className={styles.results}>
      <div className={styles.hero}>
        <Art name={isWon ? "mascot-cheer" : "mascot-hello"} className={styles.mascot} />
        <h1 className={styles.title}>{cut?.title ?? title}</h1>
        {(cut === null ? details : [cut.detail]).map(detail => (
          <p key={detail} className={styles.detail}>
            {detail}
          </p>
        ))}
        <LapDone />
      </div>
      <AgainLevel segment={segment} />
      <ScoreLabel title="النتائج" subtitle={`بعد «${SEGMENT_NAME[segment]}»`} gains={gains} />
      {children}
    </section>
  );
};
