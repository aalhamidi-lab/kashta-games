import type { Segment, Settings, SettingsPatch } from "#game/index.ts";
import { GROUPS } from "#web/copy/segments.ts";
import { levelRow, settingChips } from "#web/host/setting-chips.ts";
import { Chips } from "#web/ui/chips.tsx";
import { GroupHead } from "#web/ui/group-head.tsx";

import styles from "#web/host/setting-groups.module.css";

interface SettingGroupsProps {
  settings: Settings;
  categories: string[];
  removed: Segment[];
  onChange: (patch: SettingsPatch) => void;
}

export const SettingGroups = ({ settings, categories, removed, onChange }: SettingGroupsProps) => {
  const chipsOf = settingChips(settings, { categories, removed }, onChange);
  const level = levelRow(settings, onChange);
  const groups = GROUPS.filter(group => chipsOf[group].length > 0).map(group => (
    <section key={group} className={styles.group}>
      <GroupHead group={group} />
      {chipsOf[group].map(({ label, chips }) => (
        <Chips key={label} label={label} chips={chips} />
      ))}
      {group === "shares" && !removed.includes("poll") && (
        <p className={styles.note}>«وش تسوي لو؟» وقت اختيارها مثل المسابقة، وعدد مواقفها على عددكم.</p>
      )}
    </section>
  ));
  return (
    <>
      <Chips label={level.label} chips={level.chips} />
      {groups}
    </>
  );
};
