import { useSyncExternalStore } from "react";

import { VERSION } from "#web/copy/credit.ts";
import { credit } from "#web/credit.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/credit.module.css";

interface CreditProps {
  hasVersion?: boolean;
  className?: string | undefined;
}

// what: the last line of every page, which the owner writes in the settings of the site.
export const Credit = ({ hasVersion = false, className }: CreditProps) => {
  const line = useSyncExternalStore(credit.subscribe, credit.get);
  if (line === "" && !hasVersion) return null;
  return (
    <footer className={cx(styles.credit, className)}>
      {line !== "" && <span>{line}</span>}
      {hasVersion && <span>{VERSION}</span>}
    </footer>
  );
};
