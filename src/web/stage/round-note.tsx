import styles from "#web/stage/round-clock.module.css";

export const RoundNote = ({ text }: { text: string }) => (
  <div className={styles.row}>
    <p className={styles.text}>{text}</p>
  </div>
);
