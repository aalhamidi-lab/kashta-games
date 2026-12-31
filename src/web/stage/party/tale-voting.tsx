import type { TaleView } from "#game/index.ts";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { TaleWho } from "#web/stage/party/tale-who.tsx";
import { TrueOrNot } from "#web/stage/party/true-or-not.tsx";
import { useBluffer } from "#web/stage/party/use-bluffer.ts";
import { useTale } from "#web/stage/party/use-tale.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

const waitHint = (isTeller: boolean, isPlayer: boolean) => {
  if (isTeller) return "الربع يصوّتون الحين، لا تبيّن لهم";
  return isPlayer ? "وصل حكمك! ننتظر الباقين" : "الربع يصوّتون الحين";
};

export const TaleVoting = ({ tale }: { tale: TaleView }) => {
  const { people, me } = useView();
  const { judge } = useTale(tale);
  const order = people.filter(({ id, isGone }) => !isGone && id !== tale.teller).map(({ id }) => id);
  const { guests, voted } = tale;
  const asked = useBluffer({ step: "voting", order, guests, written: [], voted });
  const { person, isPlayer, isCovered, isPassedOn, uncover } = asked;
  if (person !== null && isCovered) return <PassPhone person={person} hint="التصويت بالسر" onReady={uncover} />;
  if (person === null) {
    return (
      <>
        <TaleWho tale={tale} hint={waitHint(tale.teller === me, isPlayer)} />
        <PartyFaces label="اللي صوّتوا" waitedFor={order} done={voted} />
      </>
    );
  }
  return (
    <>
      <div className={styles.card}>
        <p className={styles.swapped}>{`سالفة ${nameOf(people, tale.teller)} عن`}</p>
        <h2 className={styles.question}>{tale.topic}</h2>
      </div>
      <p className={styles.note}>{isPassedOn ? `وش حكم ${nameOf(people, person)}؟` : "وش حكمك؟"}</p>
      <TrueOrNot label="وش حكمك؟" onChoose={isTrue => judge(person, isTrue)} />
    </>
  );
};
