import type { DialView } from "#game/index.ts";
import { DialAiming } from "#web/stage/dial/dial-aiming.tsx";
import { DialBoard } from "#web/stage/dial/dial-board.tsx";
import { dialPaid, shownText } from "#web/stage/dial/dial-words.ts";
import { Gauge } from "#web/stage/dial/gauge.tsx";
import { HintCard } from "#web/stage/dial/hint-card.tsx";
import { HintForm } from "#web/stage/dial/hint-form.tsx";
import { HintWait } from "#web/stage/dial/hint-wait.tsx";
import { useDial } from "#web/stage/dial/use-dial.ts";
import { PaidList } from "#web/stage/party/paid-list.tsx";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { TurnCard } from "#web/stage/party/turn-card.tsx";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

export const DialPart = ({ dial }: { dial: DialView }) => {
  const { me } = useView();
  const { start, take } = useDial(dial);
  if (dial.step === "ready") {
    return (
      <TurnCard
        stage={dial}
        person={dial.giver}
        own="دورك تدلّهم!"
        others="الكلمة عند"
        hint="النجمة سر، وكلمة وحدة تدلّ على مكانها"
        onStart={start}
      />
    );
  }
  if (dial.step === "aiming") return <DialAiming dial={dial} />;
  if (dial.step === "shown") {
    return (
      <DialBoard isShown>
        <HintCard dial={dial} />
        <Gauge from={dial.from} to={dial.to} target={dial.target} aims={dial.aims} />
        <p className={styles.note}>{shownText(dial, me)}</p>
        <PaidList paid={dialPaid(dial)} />
      </DialBoard>
    );
  }
  if (dial.mustHandOver) return <PassPhone person={dial.giver} hint="الكلمة تنكتب من هذا الجوال" onReady={take} />;
  return dial.isGiving ? <HintForm key={`${dial.no} ${dial.from}`} dial={dial} /> : <HintWait dial={dial} />;
};
