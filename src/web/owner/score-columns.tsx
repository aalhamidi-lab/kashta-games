import { arabicNumber, scoreText } from "#web/copy/arabic.ts";

import styles from "#web/owner/score-columns.module.css";

interface ScoreColumnsProps {
  label: string;
  scores: number[];
}

// what: how many gave each mark, as a column over it.
export const ScoreColumns = ({ label, scores }: ScoreColumnsProps) => {
  const highest = Math.max(1, ...scores);
  const columns = scores.map((count, place) => ({ mark: place + 1, count }));
  return (
    <ol className={styles.columns} aria-label={label}>
      {columns.map(({ mark, count }) => (
        <li key={mark} aria-label={`${arabicNumber(mark)} من ١٠: ${scoreText(count)}`}>
          <span className={styles.count}>{count > 0 && arabicNumber(count)}</span>
          <span className={styles.column} style={{ height: `${(count / highest) * 100}px` }} />
          <span className={styles.mark}>{arabicNumber(mark)}</span>
        </li>
      ))}
    </ol>
  );
};
