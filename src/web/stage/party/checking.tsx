import type { BluffView } from "#game/index.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useAct } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/party/bluff.module.css";

// what: the host reads what was written before everyone does, and takes away what does not suit them.
export const Checking = ({ bluff }: { bluff: Pick<BluffView, "id" | "answers" | "dropped"> }) => {
  const act = useAct();
  const isOnePhone = useIsOnePhone();
  const { id: game, answers, dropped } = bluff;
  if (answers.length === 0) return <p className={styles.note}>المدير يقرأ الأجوبة، وتطلع لكم الحين</p>;
  return (
    <>
      <p className={styles.note}>
        {isOnePhone
          ? "شيلوا اللي ما يناسب أو معناه مثل غيره، ثم اضغطوا «اعرضها للكل»"
          : "تشوفها أنت بس. شيل اللي ما يناسب أو معناه مثل غيره، ثم اعرضها للكل"}
      </p>
      <ul className={styles.answers} aria-label="الأجوبة قبل ما تطلع">
        {answers.map(({ id, text }) => {
          const isDropped = dropped.includes(id);
          return (
            <li key={id} className={cx(styles.checked, isDropped && styles.dropped)}>
              {isDropped ? <s>{text}</s> : <span>{text}</span>}
              <Button
                tone={isDropped ? "sun" : "mist"}
                size="small"
                onClick={() => void act({ type: "dropAnswer", game, answer: id })}
              >
                {isDropped ? "رجّعه" : "شيل"}
              </Button>
            </li>
          );
        })}
      </ul>
    </>
  );
};
