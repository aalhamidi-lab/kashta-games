import type { BluffView } from "#game/index.ts";
import { AnswerList } from "#web/stage/party/answer-list.tsx";
import { LieForm } from "#web/stage/party/lie-form.tsx";
import { PartyFaces } from "#web/stage/party/party-faces.tsx";
import { nameOf } from "#web/stage/party/party-words.ts";
import { PassPhone } from "#web/stage/party/pass-phone.tsx";
import { useBluffer } from "#web/stage/party/use-bluffer.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

const COPY = {
  writing: { hint: "تكتب جوابك بالسر", done: "وصل جوابك! ننتظر الباقين", faces: "اللي كتبوا" },
  choosing: { hint: "تختار بالسر", done: "وصل اختيارك! ننتظر الباقين", faces: "اللي اختاروا" },
} as const;

interface BluffPartProps {
  bluff: BluffView;
  step: "writing" | "choosing";
}

// what: everyone writes in secret, and then everyone chooses in secret, on their own phone or on one that goes around.
export const BluffPart = ({ bluff, step }: BluffPartProps) => {
  const { people } = useView();
  const { person, isPlayer, isCovered, isPassedOn, uncover } = useBluffer({ ...bluff, step });
  const { hint, done, faces } = COPY[step];
  if (person !== null && isCovered) return <PassPhone person={person} hint={hint} onReady={uncover} />;
  if (person === null) {
    return (
      <>
        <p className={styles.note}>{isPlayer ? done : "الربع يلعبون الحين"}</p>
        <PartyFaces label={faces} waitedFor={bluff.order} done={step === "writing" ? bluff.written : bluff.voted} />
      </>
    );
  }
  return (
    <>
      {isPassedOn && <p className={styles.note}>{`دور ${nameOf(people, person)}`}</p>}
      {step === "writing" ? (
        <LieForm key={`${bluff.no} ${person}`} bluff={bluff} person={person} />
      ) : (
        <AnswerList key={`${bluff.no} ${person}`} bluff={bluff} person={person} />
      )}
    </>
  );
};
