import styles from "#web/ui/tabs.module.css";

interface TabsProps<T extends string> {
  label: string;
  tabs: readonly { value: T; label: string }[];
  current: T;
  onChange: (value: T) => void;
}

export const Tabs = <T extends string>({ label, tabs, current, onChange }: TabsProps<T>) => (
  <div role="group" aria-label={label} className={styles.tabs}>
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
