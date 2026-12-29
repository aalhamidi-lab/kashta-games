import type { BombView } from "#game/index.ts";
import { useFuse } from "#web/sound/use-fuse.ts";
import { BombHolder } from "#web/stage/party/bomb-holder.tsx";
import { lostText } from "#web/stage/party/bomb-words.ts";
import { partyNote } from "#web/stage/party/party-clock.ts";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { useTableState, useView } from "#web/table/use-table.ts";
import { Fit } from "#web/tv/fit.tsx";
import { TvHead } from "#web/tv/tv-head.tsx";
import { TvPartyEnd } from "#web/tv/tv-party-end.tsx";

import styles from "#web/tv/tv-bomb.module.css";
import round from "#web/tv/tv-round.module.css";

export const TvBomb = ({ bomb }: { bomb: BombView }) => {
  const { people } = useView();
  const { isSpeaker } = useTableState();
  const { step, question, gains } = bomb;
  useFuse(step === "burning" && isSpeaker);
  if (step === "over") {
    return <TvPartyEnd title={wonTitle(bomb, people)} details={lostText(bomb, people)} gains={gains} />;
  }
  return (
    <>
      <TvHead segment="bomb" note={partyNote(bomb)} clock={null} />
      <Fit>
        <div className={styles.sizes}>
          <BombHolder bomb={bomb} isRoom />
        </div>
        {step === "burning" && question !== null && (
          <div className={round.card}>
            <h2 className={round.question}>{question.text}</h2>
          </div>
        )}
      </Fit>
    </>
  );
};
