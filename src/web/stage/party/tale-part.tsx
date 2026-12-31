import type { TaleView } from "#game/index.ts";
import { TaleChoice } from "#web/stage/party/tale-choice.tsx";
import { TaleStamp } from "#web/stage/party/tale-stamp.tsx";
import { TaleTelling } from "#web/stage/party/tale-telling.tsx";
import { TaleVoting } from "#web/stage/party/tale-voting.tsx";
import { TaleWho } from "#web/stage/party/tale-who.tsx";
import { taleVerdict } from "#web/stage/party/tale-words.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/tale.module.css";

export const TalePart = ({ tale }: { tale: TaleView }) => {
  const { me } = useView();
  const key = `${tale.no} ${tale.teller}`;
  if (tale.step === "ready") {
    return tale.isTelling ? (
      <TaleChoice key={key} tale={tale} />
    ) : (
      <TaleWho tale={tale} hint="الاختيار بالسر: صدق ولا هياط" />
    );
  }
  if (tale.step === "telling") return <TaleTelling tale={tale} />;
  if (tale.step === "voting") return <TaleVoting key={key} tale={tale} />;
  const mine = taleVerdict(tale, me);
  return (
    <>
      <TaleStamp tale={tale} />
      {mine !== null && <p className={styles.mine}>{mine}</p>}
    </>
  );
};
