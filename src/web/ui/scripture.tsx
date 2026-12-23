import { splitMushaf } from "#web/copy/mushaf.ts";

import styles from "#web/ui/scripture.module.css";

interface ScriptureProps {
  text: string;
  isVerse?: boolean;
}

export const Scripture = ({ text, isVerse = false }: ScriptureProps) =>
  splitMushaf(text, isVerse).map(({ start, text: run, isMushaf }) =>
    isMushaf ? (
      <span key={start} className={styles.mushaf}>
        {run}
      </span>
    ) : (
      run
    )
  );
