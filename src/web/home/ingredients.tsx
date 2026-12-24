import { GROUP_NOTE, GROUP_SEGMENTS, GROUPS } from "#web/copy/segments.ts";
import { GroupHead } from "#web/ui/group-head.tsx";
import { SegmentFace } from "#web/ui/segment-face.tsx";

import home from "#web/home/home.module.css";
import styles from "#web/home/ingredients.module.css";
import cards from "#web/ui/segment-card.module.css";

export const Ingredients = () => (
  <section className={styles.ingredients}>
    <h2 className={home.heading}>المكوّنات</h2>
    {GROUPS.map(group => (
      <section key={group} className={styles.group}>
        <GroupHead group={group} note={GROUP_NOTE[group]} />
        <ul className={cards.rows}>
          {GROUP_SEGMENTS[group].map(segment => (
            <li key={segment} data-segment={segment}>
              <div className={cards.card}>
                <SegmentFace segment={segment} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </section>
);
