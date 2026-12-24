import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/tv/tv-turn.module.css";

// what: what the screen shows to a phone that stands upright, because a television lies on its side.
export const TvTurn = () => (
  <section className={styles.turn}>
    <span className={styles.phone}>
      <Icon name="phone" />
    </span>
    <h1 className={styles.title}>اقلب الجوال بالعرض</h1>
    <ol className={styles.steps}>
      <li>إذا ما انقلبت الشاشة، افتح مركز التحكم وطفّ قفل الدوران</li>
      <li>من مركز التحكم اضغط «انعكاس الشاشة» واختر التلفزيون</li>
    </ol>
  </section>
);
