import type { BluffView } from "#game/index.ts";
import { useIsOnePhone } from "#web/table/use-is-one-phone.ts";
import { useAct } from "#web/table/use-table.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";

import styles from "#web/stage/party/bluff.module.css";

// what: the host reads what was written before everyone does, and takes away what does not suit them.
export const Checking = ({ bluff }: { bluff: BluffView }) => {
  const act = useAct();
  const isOnePhone = useIsOnePhone();
  const { id: game, answers } = bluff;
  if (answers.length === 0) return <p className={styles.note}>المدير يقرأ الأجوبة، وتطلع لكم الحين</p>;
  return (
    <>
      <p className={styles.note}>
        {isOnePhone
          ? "شيلوا اللي ما يناسب، ثم اضغطوا «اعرضها للكل»"
          : "تشوفها أنت بس. شيل اللي ما يناسب، ثم اعرضها للكل"}
      </p>
      <ul className={styles.answers} aria-label="الأجوبة قبل ما تطلع">
        {answers.map(({ id, text }) => (
          <li key={id} className={styles.checked}>
            <span>{text}</span>
            <ConfirmButton
              tone="mist"
              size="small"
              question="أشيله؟"
              onConfirm={() => void act({ type: "dropAnswer", game, answer: id })}
            >
              شيل
            </ConfirmButton>
          </li>
        ))}
      </ul>
    </>
  );
};
