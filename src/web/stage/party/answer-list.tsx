import type { BluffView } from "#game/index.ts";
import { usePickAnswer } from "#web/stage/party/use-pick-answer.ts";
import { Button } from "#web/ui/button.tsx";

import styles from "#web/stage/party/bluff.module.css";

interface AnswerListProps {
  bluff: BluffView;
  person: string;
}

export const AnswerList = ({ bluff, person }: AnswerListProps) => {
  const { picked, choose, send } = usePickAnswer(bluff, person);
  return (
    <>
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
              {isOwn && <span className={styles.tag}>جوابك</span>}
            </button>
          );
        })}
      </div>
      <Button tone="ink" size="big" isWide disabled={picked === null} className={styles.confirm} onClick={send}>
        {picked === null ? "وين الجواب الصحيح؟" : "هذا هو الصحيح"}
      </Button>
    </>
  );
};
