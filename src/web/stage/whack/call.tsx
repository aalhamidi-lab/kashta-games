import type { Head } from "#game/index.ts";
import { isLong, wantedName } from "#web/stage/whack/wanted-words.ts";
import { cx } from "#web/ui/cx.ts";
import { Face } from "#web/ui/face.tsx";

import styles from "#web/stage/whack/call.module.css";

interface CallProps {
  head: Head;
  reader: string | null;
}

// why: the eyes are on the pots, so a new sign shows there first.
export const Call = ({ head, reader }: CallProps) => {
  const name = wantedName(head, reader);
  return (
    <div role="status" className={styles.call}>
      <Face face={head.face} />
      <p className={styles.words}>
        <span className={styles.order}>اجلد</span>{" "}
        <span className={cx(styles.name, isLong(name) && styles.long)}>{name}</span>
      </p>
    </div>
  );
};
