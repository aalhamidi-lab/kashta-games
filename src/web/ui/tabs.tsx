import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/tabs.module.css";

interface TabsProps<T extends string> {
  label: string;
  tabs: readonly { value: T; label: string }[];
  current: T;
  onChange: (value: T) => void;
}

const ONE_ROW = 5;

export const Tabs = <T extends string>({ label, tabs, current, onChange }: TabsProps<T>) => (
  <div role="group" aria-label={label} className={cx(styles.tabs, tabs.length > ONE_ROW && styles.many)}>
    {tabs.map(tab => (
      <button
        key={tab.value}
        type="button"
        className={styles.tab}
        aria-pressed={tab.value === current}
        onClick={() => onChange(tab.value)}
      >
        {tab.label}
      </button>
    ))}
  </div>
);
