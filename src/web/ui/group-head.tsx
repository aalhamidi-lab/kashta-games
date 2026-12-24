import { GROUP_NAME, type Group } from "#web/copy/segments.ts";
import { Icon, type IconName } from "#web/ui/icon.tsx";

import styles from "#web/ui/group-head.module.css";

const ICONS: Record<Group, IconName> = { contests: "trophy", shares: "talk" };

export const GroupHead = ({ group, note }: { group: Group; note?: string }) => (
  <header className={styles.head} data-group={group}>
    <span className={styles.mark}>
      <Icon name={ICONS[group]} />
    </span>
    <h3 className={styles.name}>{GROUP_NAME[group]}</h3>
    {note !== undefined && <p className={styles.note}>{note}</p>}
  </header>
);
