import type { Settings, SettingsPatch } from "#game/index.ts";
import { GROUPS } from "#web/copy/segments.ts";
import { settingChips } from "#web/host/setting-chips.ts";
import { Chips } from "#web/ui/chips.tsx";
import { GroupHead } from "#web/ui/group-head.tsx";

import styles from "#web/host/setting-groups.module.css";

interface SettingGroupsProps {
  settings: Settings;
  categories: string[];
  onChange: (patch: SettingsPatch) => void;
}

export const SettingGroups = ({ settings, categories, onChange }: SettingGroupsProps) => {
  const chipsOf = settingChips(settings, categories, onChange);
  return GROUPS.map(group => (
    <section key={group} className={styles.group}>
      <GroupHead group={group} />
      {chipsOf[group].map(({ label, chips }) => (
        <Chips key={label} label={label} chips={chips} />
      ))}
      {group === "shares" && <p className={styles.note}>«وش تسوي لو؟» وقتها وعدد مواقفها مثل المسابقة.</p>}
    </section>
  ));
};
