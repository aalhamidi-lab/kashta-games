import { Art } from "#web/ui/art.tsx";

import styles from "#web/ui/message.module.css";

export const Message = ({ title, text }: { title: string; text: string }) => (
  <main className={styles.message}>
    <Art name="mascot-oops" className={styles.mascot} />
    <h1 className={styles.title}>{title}</h1>
    <p className={styles.text}>{text}</p>
    <a href="/" className={styles.link}>
      الصفحة الرئيسية
    </a>
  </main>
);
