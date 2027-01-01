import { arabicNumber } from "#web/copy/arabic.ts";
import { atTable } from "#web/table/one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/room/seated.module.css";

// what: who is in already, the last one first, right under the box: the list of the points is further down the page.
export const Seated = () => {
  const people = atTable(useView());
  if (people.length === 0) return null;
  return (
    <div className={styles.seated}>
      <b className={styles.count}>{`معكم ${arabicNumber(people.length)}`}</b>
      <ul className={styles.list} aria-label="اللي انضافوا">
        {[...people].reverse().map(({ id, name, face }) => (
          <li key={id} className={styles.person}>
            <Face face={face} size={24} />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
};
