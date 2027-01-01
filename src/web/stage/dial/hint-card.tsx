import type { DialView } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/stage/party/bluff.module.css";

export const HintCard = ({ dial: { giver, hint } }: { dial: Pick<DialView, "giver" | "hint"> }) => {
  const { people } = useView();
  return (
    <div className={styles.card}>
      <p className={styles.swapped}>{`كلمة ${nameOf(people, giver)}`}</p>
      <h2 className={styles.question}>{hint === "" ? "ما انكتبت كلمة" : hint}</h2>
    </div>
  );
};
