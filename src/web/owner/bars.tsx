import styles from "#web/owner/bars.module.css";

interface Bar {
  key: string;
  label: string;
  note?: string;
  // what: how much of its place the bar fills, out of a hundred.
  share: number;
  value: string;
}

export const Bars = ({ bars }: { bars: Bar[] }) => (
  <ul className={styles.bars}>
    {bars.map(({ key, label, note, share, value }) => (
      <li key={key} className={styles.bar}>
        <span className={styles.label}>
          {label} {note !== undefined && <small>{note}</small>}
        </span>
        <span className={styles.value}>{value}</span>
        <span className={styles.track}>
          <span className={styles.fill} style={{ width: `${share}%` }} />
        </span>
      </li>
    ))}
  </ul>
);
