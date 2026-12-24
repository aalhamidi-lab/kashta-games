import type { BalloonsView } from "#game/index.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/balloons/sky-player.module.css";

// what: whose turn it is when one phone goes around, and what the others have to do about it.
export const SkyPlayer = ({ ask: { player, canPop } }: { ask: BalloonsView }) => {
  const { people, me } = useView();
  const person = people.find(({ id }) => id === player);
  if (person === undefined) return null;
  const isMine = person.id === me;
  return (
    <div className={styles.player}>
      <Face face={person.face} />
      <p className={styles.name}>{isMine ? "دورك!" : `الدور على ${person.name}`}</p>
      {canPop && !isMine && <p className={styles.hint}>مرّروا الجوال</p>}
    </div>
  );
};
