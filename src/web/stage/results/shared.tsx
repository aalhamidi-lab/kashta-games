import styles from "#web/stage/results/shared.module.css";

export const Shared = ({ texts }: { texts: string[] }) => (
  <div className={styles.shared}>
    <h2 className={styles.title}>من اللي قالوه سوا</h2>
    <ul className={styles.texts}>
      {texts.map(text => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  </div>
);
