import styles from "#web/stage/sure/sure-topic.module.css";

export const SureTopic = ({ category }: { category: string }) => (
  <div className={styles.topic}>
    <p className={styles.about}>السؤال الجاي عن</p>
    <h2 className={styles.category}>{category}</h2>
  </div>
);
