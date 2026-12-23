import styles from "#web/ui/field.module.css";

interface SelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

export const Select = ({ label, value, options, onChange }: SelectProps) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    <select className={styles.input} value={value} onChange={({ target }) => onChange(target.value)}>
      {options.map(option => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);
