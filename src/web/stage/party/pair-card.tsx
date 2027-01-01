import type { OutsiderView } from "#game/index.ts";
import { nameOf } from "#web/stage/party/party-words.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/party/pair-card.module.css";

interface PairCardProps {
  game: OutsiderView;
  me: string | null;
  isHost: boolean;
}

// what: who asks whom now. The television draws it with sizes of its own.
export const PairCard = ({ game: { turn, topic }, me, isHost }: PairCardProps) => {
  const { people } = useView();
  const faceOf = (id: string) => people.find(person => person.id === id)?.face ?? 0;
  if (turn === null) {
    return (
      <div className={styles.card}>
        <h2 className={styles.title}>خلصت الأسئلة</h2>
        <p className={styles.hint}>{isHost ? "لفّة ثانية ولا نصوّت؟" : "مين تشكّون فيه؟ تناقشوا"}</p>
      </div>
    );
  }
  const from = nameOf(people, turn.from);
  const to = nameOf(people, turn.to);
  const others = turn.to === me ? `جاوب على سؤال ${from}` : `السؤال من ${from} إلى ${to}`;
  return (
    <div className={styles.card}>
      <div className={styles.faces} aria-hidden="true">
        <Face face={faceOf(turn.from)} />
        <span className={styles.arrow}>
          <Icon name="back" />
        </span>
        <Face face={faceOf(turn.to)} />
      </div>
      <h2 className={styles.title}>{turn.from === me ? `اسأل ${to}` : others}</h2>
      <p className={styles.hint}>{`سؤال واحد عن السالفة (${topic})، والجواب بدون ما ينفضح شي`}</p>
    </div>
  );
};
