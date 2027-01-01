import type { DialView } from "#game/index.ts";
import { DialBoard } from "#web/stage/dial/dial-board.tsx";
import { Gauge } from "#web/stage/dial/gauge.tsx";
import { HintCard } from "#web/stage/dial/hint-card.tsx";
import { NeedleForm } from "#web/stage/dial/needle-form.tsx";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { useBluffer } from "#web/stage/party/use-bluffer.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

const waitText = (isGiver: boolean, isPlayer: boolean) => {
  if (isGiver) return "ربعك يحرّكون إبرهم الحين، لا تلمّح";
  return isPlayer ? "ثبتت إبرتك! ننتظر الباقين" : "الربع يحرّكون إبرهم الحين";
};

export const DialAiming = ({ dial }: { dial: DialView }) => {
  const { people, me } = useView();
  const { order, guests, aimed, giver, mine, no } = dial;
  const asked = useBluffer({ step: "choosing", order, guests, written: [], voted: aimed });
  const { person, isPlayer, isCovered, isPassedOn, uncover } = asked;
  if (person !== null && isCovered) return <PassPhone person={person} hint="تحرّك إبرتك بالسر" onReady={uncover} />;
  return (
    <DialBoard>
      <HintCard dial={dial} />
      {person === null ? (
        <>
          <Gauge from={dial.from} to={dial.to} target={dial.target} />
          <p className={styles.note}>{waitText(me === giver, isPlayer)}</p>
          <PartyFaces label="اللي ثبّتوا" waitedFor={order} done={aimed} />
        </>
      ) : (
        <>
          {isPassedOn && <p className={styles.note}>{`دور ${nameOf(people, person)}`}</p>}
          <NeedleForm key={`${no} ${person}`} dial={dial} person={person} start={person === me ? mine : null} />
        </>
      )}
    </DialBoard>
  );
};
