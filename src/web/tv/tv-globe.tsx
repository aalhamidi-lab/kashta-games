import type { ReactNode } from "react";

import type { GlobeView, RoundView } from "#game/index.ts";
import { Globe } from "#web/globe/globe.tsx";
import { goalFor, marksOn } from "#web/stage/globe/on-globe.ts";
import { Pins } from "#web/stage/globe/pins.tsx";
import { Fit } from "#web/tv/fit.tsx";
import { TvAnswers } from "#web/tv/tv-answers.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvTurnVerdict } from "#web/tv/tv-turn-verdict.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/tv/tv-globe.module.css";
import stage from "#web/tv/tv-round.module.css";

interface TvGlobeProps {
  round: RoundView;
  ask: GlobeView;
  note: string;
  clock: ReactNode;
}

const endOf = (ask: GlobeView, [next]: string[]) =>
  ask.player === null ? <TvVerdict ask={ask} segment="globe" /> : <TvTurnVerdict ask={ask} next={next} />;

export const TvGlobe = ({ round: { queue }, ask, note, clock }: TvGlobeProps) => (
  <>
    <TvHead segment="globe" note={note} clock={clock} />
    <div className={styles.row}>
      <Fit>
        <div className={cx(stage.card, styles.card)}>
          <h2 className={stage.question}>{ask.text}</h2>
        </div>
      </Fit>
      <Globe marks={marksOn(ask, null)} goal={goalFor(ask, () => true)} isFar>
        <Pins ask={ask} />
      </Globe>
    </div>
    {ask.isRevealed ? endOf(ask, queue) : <TvAnswers ask={ask} isRace={false} />}
  </>
);
