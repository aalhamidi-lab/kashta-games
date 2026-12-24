import { arabicNumber } from "#web/copy/arabic.ts";
import { Button, type ButtonProps } from "#web/ui/button.tsx";

import styles from "#web/ui/rating-grid.module.css";

const VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

interface RatingGridProps {
  value: number | null;
  tone?: ButtonProps["tone"];
  onChoose: (value: number) => void;
}

export const RatingGrid = ({ value, tone = "salt", onChoose }: RatingGridProps) => (
  <div className={styles.grid} role="group" aria-label="التقييم">
    {VALUES.map(rating => (
      <Button
        key={rating}
        className={styles.value}
        tone={value === rating ? "ink" : tone}
        aria-pressed={value === rating}
        onClick={() => onChoose(rating)}
      >
        {arabicNumber(rating)}
      </Button>
    ))}
  </div>
);
