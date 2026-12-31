import { cx } from "#web/ui/cx.ts";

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
  // what: a few short choices that share one line of any phone.
  isEven?: boolean;
  chips: Chip[];
}

export const Chips = ({ label, isLabelHidden = false, isEven = false, chips }: ChipsProps) => (
  <fieldset className={styles.field}>
    <legend className={isLabelHidden ? "hiddenText" : styles.label}>{label}</legend>
    <div className={cx(styles.chips, isEven && styles.even)}>
      {chips.map(({ key, label: text, isOn, onPress }) => (
        <button key={key} type="button" className={styles.chip} aria-pressed={isOn} onClick={onPress}>
          {text}
        </button>
      ))}
    </div>
  </fieldset>
);
