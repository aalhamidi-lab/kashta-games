import type { Award } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/party/paid-list.module.css";

// what: what this turn gave to each of those who got something.
export const PaidList = ({ paid }: { paid: Award[] }) => {
  const { people } = useView();
  const known = paid.flatMap(({ person, points }) => {
    const who = people.find(({ id }) => id === person);
    return who === undefined ? [] : [{ ...who, points }];
  });
  if (known.length === 0) return null;
  return (
    <ul className={styles.paid} aria-label="نقاط هذا الدور">
      {known.map(({ id, name, face, points }) => (
        <li key={id}>
          <span className={styles.face}>
            <Face face={face} />
          </span>
          <span className={styles.name}>{name}</span>
          <b>{arabicNumber(points)}</b>
        </li>
      ))}
    </ul>
  );
};
