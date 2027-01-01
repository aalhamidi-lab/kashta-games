import { GROUP_NAME, type Shelf } from "#web/copy/segments.ts";
import { Icon, type IconName } from "#web/ui/icon.tsx";

import styles from "#web/ui/group-head.module.css";

const ICONS: Record<Shelf | "removed", IconName> = {
  new: "new",
  warmups: "people",
  contests: "trophy",
  games: "dice",
  shares: "talk",
  ending: "crown",
  removed: "remove",
};

interface GroupHeadProps {
  group: Shelf | "removed";
  note?: string | undefined;
}

export const GroupHead = ({ group, note }: GroupHeadProps) => (
  <header className={styles.head} data-group={group}>
    <span className={styles.mark}>
      <Icon name={ICONS[group]} />
    </span>
    <h3 className={styles.name}>{GROUP_NAME[group]}</h3>
    {note !== undefined && <p className={styles.note}>{note}</p>}
  </header>
);
