import { watchersText } from "#web/copy/watchers.ts";
import { useTableState } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/room/watchers.module.css";

// why: somebody who guessed the code could follow the evening unseen, so everyone can tell how many look on.
export const WatchersLine = () => {
  const text = watchersText(useTableState().watchers);
  return text === null ? null : (
    <p className={styles.line}>
      <Icon name="eye" />
      {text}
    </p>
  );
};
