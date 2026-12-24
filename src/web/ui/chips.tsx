import styles from "#web/ui/chips.module.css";

interface Chip {
  key: string;
  label: string;
  isOn: boolean;
  onPress: () => void;
}

interface ChipsProps {
  label: string;
  // why: a heading right above may already say it, and only a screen reader still needs it.
  isLabelHidden?: boolean;
  chips: Chip[];
}

export const Chips = ({ label, isLabelHidden = false, chips }: ChipsProps) => (
  <fieldset className={styles.field}>
    <legend className={isLabelHidden ? "hiddenText" : styles.label}>{label}</legend>
    <div className={styles.chips}>
      {chips.map(({ key, label: text, isOn, onPress }) => (
        <button key={key} type="button" className={styles.chip} aria-pressed={isOn} onClick={onPress}>
          {text}
        </button>
      ))}
    </div>
  </fieldset>
);
