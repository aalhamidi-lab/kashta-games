import type { PointRule } from "#web/copy/points.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/point-rules.module.css";

interface PointRulesProps {
  rules: PointRule[];
  className?: string | undefined;
}

// what: where the points of a segment come from, each amount beside what it is given for.
export const PointRules = ({ rules, className }: PointRulesProps) =>
  rules.length === 0 ? null : (
    <ul className={cx(styles.rules, className)} aria-label="توزيع النقاط">
      {rules.map(({ points, text, isLoss = false }) => (
        <li key={text} className={styles.rule}>
          <strong className={cx(styles.points, isLoss && styles.loss)}>{points}</strong>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
