import { arabicNumber } from "#web/copy/arabic.ts";
import { watchersIn } from "#web/copy/watchers.ts";
import { useTableState } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/room/watchers.module.css";

export const WatchersBadge = () => {
  const count = watchersIn(useTableState().watchers);
  return count === 0 ? null : (
    <span className={styles.badge}>
      <Icon name="eye" />
      {arabicNumber(count)}
    </span>
  );
};
