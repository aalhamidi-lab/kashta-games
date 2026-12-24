import type { ReactNode } from "react";

import type { BalloonsView } from "#game/index.ts";
import { RightWords } from "#web/stage/balloons/right-words.tsx";
import { Sky } from "#web/stage/balloons/sky.tsx";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPoppers } from "#web/tv/tv-poppers.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";

interface TvBalloonsProps {
  ask: BalloonsView;
  note: string;
  clock: ReactNode;
}

export const TvBalloons = ({ ask, note, clock }: TvBalloonsProps) => (
  <>
    <TvHead segment="balloons" title={`فقّع: ${ask.topic}`} note={note} clock={clock} />
    {ask.isRevealed ? (
      <>
        <Fit>
          <RightWords ask={ask} />
        </Fit>
        <TvVerdict ask={ask} segment="balloons" />
      </>
    ) : (
      <>
        <Sky ask={ask} />
        <TvPoppers ask={ask} />
      </>
    )}
  </>
);
