import type { FunnyView } from "#game/index.ts";
import { AnswerList } from "#web/stage/party/answer-list.tsx";
import { EndingForm } from "#web/stage/party/ending-form.tsx";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { useBluffer } from "#web/stage/party/use-bluffer.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

const COPY = {
  writing: { hint: "التكملة بالسر", done: "وصلت تكملتك! ننتظر الباقين", faces: "اللي كتبوا" },
  choosing: { hint: "الاختيار بالسر", done: "وصل اختيارك! ننتظر الباقين", faces: "اللي اختاروا" },
} as const;

interface FunnyPartProps {
  funny: FunnyView;
  step: "writing" | "choosing";
}

export const FunnyPart = ({ funny, step }: FunnyPartProps) => {
  const { people } = useView();
  const { person, isPlayer, isCovered, isPassedOn, uncover } = useBluffer({ ...funny, step });
  const { hint, done, faces } = COPY[step];
  if (person !== null && isCovered) return <PassPhone person={person} hint={hint} onReady={uncover} />;
  if (person === null) {
    return (
      <>
        <p className={styles.note}>{isPlayer ? done : "الربع يلعبون الحين"}</p>
        <PartyFaces label={faces} waitedFor={funny.order} done={step === "writing" ? funny.written : funny.voted} />
      </>
    );
  }
  const turn = `${funny.no} ${person}`;
  return (
    <>
      {isPassedOn && <p className={styles.note}>{`دور ${nameOf(people, person)}`}</p>}
      {step === "writing" ? (
        <EndingForm key={turn} funny={funny} person={person} />
      ) : (
        <AnswerList key={turn} bluff={funny} person={person} ask="وش أطرف وحدة؟" confirm="هذي الأطرف" mine="تكملتك" />
      )}
    </>
  );
};
