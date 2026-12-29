import type { BombView } from "#game/index.ts";
import { useFuse } from "#web/sound/use-fuse.ts";
import { BombGains } from "#web/stage/party/bomb-gains.tsx";
import { BombHolder } from "#web/stage/party/bomb-holder.tsx";
import { BombOptions } from "#web/stage/party/bomb-options.tsx";
import { lostText } from "#web/stage/party/bomb-words.ts";
import { partyNote } from "#web/stage/party/party-clock.ts";
import { PartyEnd } from "#web/stage/party/party-end.tsx";
import { PartyHead } from "#web/stage/party/party-head.tsx";
import { wonTitle } from "#web/stage/party/party-words.ts";
import { useTableState, useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bomb.module.css";
import stage from "#web/stage/stage.module.css";

export const BombStage = ({ bomb }: { bomb: BombView }) => {
  const { people } = useView();
  const { isSpeaker } = useTableState();
  const { step, question, isHolding, gains, right } = bomb;
  useFuse(step === "burning" && (isHolding || isSpeaker));
  if (step === "over") {
    return <PartyEnd segment="bomb" title={wonTitle(bomb, people)} details={lostText(bomb, people)} gains={gains} />;
  }
  const isPlaying = step === "burning" && isHolding;
  return (
    <section className={stage.round}>
      <PartyHead segment="bomb" note={partyNote(bomb)} isBrief={isPlaying} />
      <BombHolder bomb={bomb} isSmall={isPlaying} />
      {step === "boom" && <BombGains bomb={bomb} />}
      {step === "burning" && question !== null && (
        <>
          <h2 className={styles.question}>{question.text}</h2>
          {isPlaying && <BombOptions bomb={bomb} />}
          <p className={stage.status} role="status">
            {right !== null && "غلط! لحظة ويطلع سؤال ثاني"}
          </p>
        </>
      )}
    </section>
  );
};
