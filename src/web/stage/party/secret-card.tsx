import type { SecretCard as Secret } from "#game/index.ts";

import styles from "#web/stage/party/party.module.css";

// why: both cards look alike from afar, or whoever sits beside would know which one it is.
export const SecretCard = ({ card, topic }: { card: Secret; topic: string }) => (
  <div className={styles.secret}>
    <p className={styles.topic}>{`السالفة عن: ${topic}`}</p>
    <p className={styles.word}>{card.word ?? "أنت برا السالفة"}</p>
    <p className={styles.hint}>
      {card.word === null ? "اسمع زين واعرف الكلمة، ولا تبيّن إنك ما تعرفها" : "واحد منكم ما يعرفها، فلا تفضحها"}
    </p>
  </div>
);
