import styles from "#web/ui/chips.module.css";

interface Chip {
  key: string;
  label: string;
  isOn: boolean;
  onPress: () => void;
}

export const Chips = ({ label, chips }: { label: string; chips: Chip[] }) => (
  <fieldset className={styles.field}>
    <legend className={styles.label}>{label}</legend>
    <div className={styles.chips}>
      {chips.map(({ key, label: text, isOn, onPress }) => (
        <button key={key} type="button" className={styles.chip} aria-pressed={isOn} onClick={onPress}>
          {text}
        </button>
      ))}
    </div>
  </fieldset>
);
