import { stepsIn } from "#web/copy/guides.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/steps.module.css";

// why: nobody reads a paragraph while the family waits, and a short numbered list is read at a glance.
export const Steps = ({ guide, className }: { guide: string; className?: string | undefined }) => (
  <ol className={cx(styles.steps, className)}>
    {stepsIn(guide).map(step => (
      <li key={step}>{step}</li>
    ))}
  </ol>
);
