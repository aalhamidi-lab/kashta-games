import { useView } from "#web/table/use-table.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/turn/turn-player.module.css";

// what: tells whoever just played on the phone of the host to give it back, because its owner plays next.
export const PhoneReturn = () => {
  const { people, me } = useView();
  const owner = people.find(({ id }) => id === me);
  return owner === undefined ? null : (
    <div className={styles.player}>
      <Face face={owner.face} isLively />
      <div>
        <p className={styles.name}>رجّعوا الجوال</p>
        <p className={styles.hint}>{`الدور للكل، ومعهم ${owner.name}`}</p>
      </div>
    </div>
  );
};
