import type { ReactNode } from "react";

import type { RoundView, SureView } from "#game/index.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvAnswers } from "#web/tv/tv-answers.tsx";
import { TvChoice } from "#web/tv/tv-choice.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvHowSure } from "#web/tv/tv-how-sure.tsx";
import { TvTurnVerdict } from "#web/tv/tv-turn-verdict.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";

interface TvSureProps {
  round: RoundView;
  ask: SureView;
  note: string;
  clock: ReactNode;
}

const endOf = (ask: SureView, [next]: string[]) =>
  ask.player === null ? <TvVerdict ask={ask} segment="sure" /> : <TvTurnVerdict ask={ask} next={next} />;

export const TvSure = ({ round: { queue }, ask, note, clock }: TvSureProps) => (
  <>
    <TvHead segment="sure" note={note} clock={clock} />
    <Fit key={ask.step}>{ask.step === "out" ? <TvChoice ask={ask} /> : <TvHowSure ask={ask} />}</Fit>
    {ask.isRevealed ? endOf(ask, queue) : <TvAnswers ask={ask} isRace={false} />}
  </>
);
