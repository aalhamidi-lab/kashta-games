import { VERSION } from "#web/copy/releases.ts";

import styles from "#web/news/version-button.module.css";

// what: the number of the version, which leads to what came with each one.
export const VersionButton = () => (
  <a href="/news" className={styles.version}>
    {VERSION}
    <span className={styles.more}>وش الجديد؟</span>
  </a>
);
