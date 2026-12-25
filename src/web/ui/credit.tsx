import { MADE_BY, VERSION } from "#web/copy/credit.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/credit.module.css";

interface CreditProps {
  hasVersion?: boolean;
  className?: string | undefined;
}

// what: the last line of every page.
export const Credit = ({ hasVersion = false, className }: CreditProps) => (
  <footer className={cx(styles.credit, className)}>
    <span>{MADE_BY}</span>
    {hasVersion && <span>{VERSION}</span>}
  </footer>
);
