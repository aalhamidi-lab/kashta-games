import type { Segment } from "#game/index.ts";
import { GROUP_NOTE, groupsWithout } from "#web/copy/segments.ts";
import { GroupHead } from "#web/ui/group-head.tsx";
import { SegmentFace } from "#web/ui/segment-face.tsx";

import home from "#web/home/home.module.css";
import styles from "#web/home/ingredients.module.css";
import cards from "#web/ui/segment-card.module.css";

export const Ingredients = ({ removed }: { removed: Segment[] }) => (
  <section className={styles.ingredients}>
    <h2 className={home.heading}>المكوّنات</h2>
    {groupsWithout(removed).map(({ group, segments }) => (
      <section key={group} className={styles.group}>
        <GroupHead group={group} note={GROUP_NOTE[group]} />
        <ul className={cards.rows}>
          {segments.map(segment => (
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
