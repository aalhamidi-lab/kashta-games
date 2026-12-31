import { LEVELS } from "#web/host/levels.ts";
import { useView } from "#web/table/use-table.ts";

import styles from "#web/tv/tv-intro.module.css";

// what: the level that the host has chosen. A mix of all of them needs no word.
export const TvLevel = () => {
  const { level } = useView().settings;
  const label = LEVELS.find(({ value }) => value === level)?.label;
  return level === null || label === undefined ? null : <p className={styles.level}>{`المستوى: ${label}`}</p>;
};
