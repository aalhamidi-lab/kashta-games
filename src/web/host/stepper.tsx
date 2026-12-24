import { LIMITS } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { useWanted } from "#web/host/use-wanted.ts";
import { IconButton } from "#web/ui/icon-button.tsx";

import styles from "#web/host/stepper.module.css";

const [FEWEST, MOST] = LIMITS.seats;

interface StepperProps {
  seats: number;
  onChange: (seats: number) => void;
}

export const Stepper = ({ seats, onChange }: StepperProps) => {
  const { shown, want } = useWanted(seats);
  const change = (next: number) => {
    want(next);
    onChange(next);
  };
  return (
    <div role="group" aria-label="عدد اللاعبين" className={styles.stepper}>
      <span className={styles.label}>أكثر عدد للاعبين</span>
      <span className={styles.control}>
        <IconButton icon="minus" label="نقّص" tone="mist" disabled={shown <= FEWEST} onClick={() => change(shown - 1)} />
        <output className={styles.value}>{arabicNumber(shown)}</output>
        <IconButton icon="plus" label="زوّد" tone="mist" disabled={shown >= MOST} onClick={() => change(shown + 1)} />
      </span>
    </div>
  );
};
