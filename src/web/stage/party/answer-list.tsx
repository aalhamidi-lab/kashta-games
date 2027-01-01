import type { BluffView } from "#game/index.ts";
import { usePickAnswer } from "#web/stage/party/use-pick-answer.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/bluff.module.css";

interface AnswerListProps {
  bluff: Pick<BluffView, "id" | "answers" | "own" | "written"> & Partial<Pick<BluffView, "shared">>;
  person: string;
  ask?: string;
  confirm?: string;
  mine?: string;
}

export const AnswerList = ({
  bluff,
  person,
  ask = "وين الجواب الصحيح؟",
  confirm = "هذا هو الصحيح",
  mine = "جوابك",
}: AnswerListProps) => {
  const { picked, choose, send } = usePickAnswer(bluff, person);
  const isTakenAway = bluff.written.includes(person) && bluff.own[person] === undefined;
  return (
    <>
      {bluff.shared?.includes(person) === true && (
        <p className={styles.note}>فيه غيرك كتب نفس الفكرة، فصار جوابكم واحد</p>
      )}
      {isTakenAway && <p className={styles.note}>{`المدير شال ${mine} من القائمة`}</p>}
      <div className={styles.answers} role="group" aria-label="الأجوبة">
        {bluff.answers.map(({ id, text }) => {
          const isOwn = bluff.own[person] === id;
          return (
            <button
              key={id}
              type="button"
              className={styles.answer}
              aria-pressed={picked === id}
              disabled={isOwn}
              onClick={() => choose(id)}
            >
              {text}
              {isOwn && <span className={styles.tag}>{mine}</span>}
            </button>
          );
        })}
      </div>
      <Button tone="ink" size="big" isWide disabled={picked === null} className={styles.confirm} onClick={send}>
        {picked === null ? ask : confirm}
      </Button>
    </>
  );
};
