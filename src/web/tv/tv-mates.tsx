import type { ReactNode } from "react";

import type { MatesView } from "#game/index.ts";
import { MatesCard } from "#web/stage/mates/mates-card.tsx";
import { hasSpokenGuesses, matesStatus, SPEAK_UP } from "#web/stage/mates/mates-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvAnswers } from "#web/tv/tv-answers.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvOption } from "#web/tv/tv-option.tsx";
import { TvVerdict } from "#web/tv/tv-verdict.tsx";

import styles from "#web/tv/tv-mates.module.css";
import round from "#web/tv/tv-round.module.css";

interface TvMatesProps {
  ask: MatesView;
  note: string;
  clock: ReactNode;
}

export const TvMates = ({ ask, note, clock }: TvMatesProps) => {
  const { people } = useView();
  // why: a television in the host's own browser speaks to the whole room, and not to the host.
  const shown = { ...ask, canTell: false };
  const waiting = ask.isAloud ? "كل واحد يقول توقعه بصوته" : matesStatus(shown, people, { picked: null, me: null });
  const isHinted = !ask.isRevealed && hasSpokenGuesses(ask, people);
  return (
    <>
      <TvHead segment="mates" note={note} clock={clock} />
      <Fit>
        <div className={styles.sizes}>
          <MatesCard ask={shown} me={null} />
        </div>
        <ol className={round.options} aria-label="الخيارات">
          {ask.options.map((option, place) => (
            <TvOption key={option} ask={shown} place={place} isVerse={false} />
          ))}
        </ol>
        {(ask.isUntold || isHinted) && (
          <p role="status" className={round.worth}>
            {ask.isUntold ? waiting : SPEAK_UP}
          </p>
        )}
      </Fit>
      {ask.isRevealed ? <TvVerdict ask={ask} segment="mates" /> : <TvAnswers ask={ask} isRace={false} />}
    </>
  );
};
