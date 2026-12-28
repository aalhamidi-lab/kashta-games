import type { TabooCard as Card } from "#game/index.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/stage/party/taboo-card.module.css";

export const TabooCard = ({ card }: { card: Card }) => (
  <div key={card.id} className={styles.card}>
    <h2 className={styles.word}>{card.word}</h2>
    <p className={styles.label}>لا تقول</p>
    <ul className={styles.banned}>
      {card.banned.map(one => (
        <li key={one}>
          <Icon name="close" />
          {one}
        </li>
      ))}
    </ul>
  </div>
);
