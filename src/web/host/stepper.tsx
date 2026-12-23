import { LIMITS } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { IconButton } from "#web/ui/icon-button.tsx";

import styles from "#web/host/stepper.module.css";

const [FEWEST, MOST] = LIMITS.seats;

interface StepperProps {
  seats: number;
  onChange: (seats: number) => void;
}

export const Stepper = ({ seats, onChange }: StepperProps) => (
  <div role="group" aria-label="عدد اللاعبين" className={styles.stepper}>
    <span className={styles.label}>أكثر عدد للاعبين</span>
    <span className={styles.control}>
      <IconButton icon="minus" label="نقّص" tone="mist" disabled={seats <= FEWEST} onClick={() => onChange(seats - 1)} />
      <output className={styles.value}>{arabicNumber(seats)}</output>
      <IconButton icon="plus" label="زوّد" tone="mist" disabled={seats >= MOST} onClick={() => onChange(seats + 1)} />
    </span>
  </div>
);
