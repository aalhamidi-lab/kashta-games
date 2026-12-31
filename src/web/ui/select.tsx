import styles from "#web/ui/field.module.css";

interface Option {
  value: string;
  label: string;
}

interface SelectProps {
  label: string;
  value: string;
  options: Option[];
  // what: more options, each group under a name of its own.
  groups?: { name: string; options: Option[] }[];
  onChange: (value: string) => void;
}

export const Select = ({ label, value, options, groups = [], onChange }: SelectProps) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    <select className={styles.input} value={value} onChange={({ target }) => onChange(target.value)}>
      {options.map(option => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
      {groups.map(group => (
        <optgroup key={group.name} label={group.name}>
          {group.options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  </label>
);
