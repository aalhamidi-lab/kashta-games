import type { SameView } from "#game/index.ts";
import { isByHand } from "#web/stage/same/by-hand.ts";
import { SamePerson } from "#web/stage/same/same-person.tsx";
import { useView } from "#web/table/use-table.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/stage/same/same-crowd.module.css";

const MANY = 10;

interface SameCrowdProps {
  ask: SameView;
  onRaise?: (person: string) => void;
}

// why: everyone keeps one place for the whole round, and lights up there, so no name moves from under a finger.
export const SameCrowd = ({ ask: { alike }, onRaise }: SameCrowdProps) => {
  const { people, isHost } = useView();
  const here = people.filter(({ isGone }) => !isGone);
  const shown = isHost ? [...here].sort((a, b) => Number(isByHand(b)) - Number(isByHand(a))) : here;
  return (
    <ul className={cx(styles.crowd, here.length > MANY && styles.many)} aria-label="اللي مثل بعض">
      {shown.map(person => (
        <li key={person.id}>
          <SamePerson
            person={person}
            isUp={alike.includes(person.id)}
            onRaise={isHost && isByHand(person) ? onRaise : undefined}
          />
        </li>
      ))}
    </ul>
  );
};
