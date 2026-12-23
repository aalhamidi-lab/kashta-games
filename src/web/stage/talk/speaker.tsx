import type { TurnView } from "#game/index.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/talk/talk-stage.module.css";

const captionOf = ({ phase, average }: TurnView, isMine: boolean) => {
  switch (phase) {
    case "ready":
      return isMine ? "جاك الدور يا" : "الدور على";
    case "talking":
      return isMine ? "تكلّم، الكل يسمعك" : "اسمعوا لـ";
    case "rating":
      return isMine ? "الربع يقيّمونك الحين" : "كم تعطون";
    case "done":
      return average === null ? "شكرًا يا" : "متوسط تقييم";
  }
};

export const Speaker = ({ turn }: { turn: TurnView }) => {
  const { isSolo } = useTable();
  const { people, me } = useView();
  const speaker = people.find(({ id }) => id === turn.speaker);
  const isMine = !isSolo && me === turn.speaker;
  return speaker === undefined ? null : (
    <div className={styles.speaker}>
      <Face face={speaker.face} size={104} />
      <p className={styles.turnOf}>{captionOf(turn, isMine)}</p>
      <h2 className={styles.name}>{speaker.name}</h2>
    </div>
  );
};
