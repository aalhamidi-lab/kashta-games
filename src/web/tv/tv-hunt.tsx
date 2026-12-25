import type { ReactNode } from "react";

import type { HuntView } from "#game/index.ts";
import { RightWords } from "#web/stage/balloons/right-words.tsx";
import { Sky } from "#web/stage/balloons/sky.tsx";
import { Beaten } from "#web/stage/whack/beaten.tsx";
import { Pots } from "#web/stage/whack/pots.tsx";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvHunters } from "#web/tv/tv-hunters.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";
import { TvWanted } from "#web/tv/tv-wanted.tsx";

interface TvHuntProps {
  ask: HuntView;
  note: string;
  clock: ReactNode;
}

export const TvHunt = ({ ask, note, clock }: TvHuntProps) => {
  const isBalloons = ask.kind === "balloons";
  return (
    <>
      {isBalloons ? (
        <TvHead segment="balloons" title={`افقع: ${ask.topic}`} note={note} clock={clock} />
      ) : (
        <TvWanted ask={ask} note={note} clock={clock} />
      )}
      {ask.isRevealed ? (
        <>
          <Fit>{isBalloons ? <RightWords ask={ask} /> : <Beaten ask={ask} />}</Fit>
          <TvVerdict ask={ask} segment={ask.kind} />
        </>
      ) : (
        <>
          {isBalloons ? <Sky ask={ask} /> : <Pots ask={ask} />}
          <TvHunters ask={ask} />
        </>
      )}
    </>
  );
};
