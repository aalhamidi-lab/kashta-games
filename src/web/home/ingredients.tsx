import { SEGMENTS } from "#game/index.ts";
import { SEGMENT_NAME, SEGMENT_TEASER } from "#web/copy/segments.ts";
import { Art } from "#web/ui/art.tsx";

import home from "#web/home/home.module.css";
import styles from "#web/home/ingredients.module.css";

const PLAYED = SEGMENTS.filter(segment => segment !== "idle");

export const Ingredients = () => (
  <section className={styles.ingredients}>
    <h2 className={home.heading}>المكوّنات</h2>
    <ul className={styles.list}>
      {PLAYED.map(segment => (
        <li key={segment} data-segment={segment}>
          <div className={styles.card}>
            <Art name={`segment-${segment}`} className={styles.art} />
            <h3 className={styles.name}>{SEGMENT_NAME[segment]}</h3>
            <p className={styles.text}>{SEGMENT_TEASER[segment]}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);
