import { useSyncExternalStore, type ReactNode } from "react";

import { credit } from "#web/credit.ts";
import { cx } from "#web/ui/cx.ts";

import styles from "#web/ui/credit.module.css";

interface CreditProps {
  // what: the number of the version, on the pages that show it.
  version?: ReactNode;
  className?: string | undefined;
}

// what: the last line of every page, which the owner writes in the settings of the site.
export const Credit = ({ version = null, className }: CreditProps) => {
  const line = useSyncExternalStore(credit.subscribe, credit.get);
  if (line === "" && version === null) return null;
  return (
    <footer className={cx(styles.credit, className)}>
      {line !== "" && <span>{line}</span>}
      {version}
    </footer>
  );
};
