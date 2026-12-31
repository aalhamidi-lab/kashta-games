import { useState } from "react";

import type { Segment } from "#game/index.ts";
import { GROUP_NOTE, groupsWithout } from "#web/copy/segments.ts";
import { AboutSegment } from "#web/mix/about-segment.tsx";
import { useView } from "#web/table/use-table.ts";
import { GroupHead } from "#web/ui/group-head.tsx";
import { SegmentFace } from "#web/ui/segment-face.tsx";

import styles from "#web/room/segments-to-see.module.css";
import cards from "#web/ui/segment-card.module.css";

// why: only the host starts a segment, but whoever waits wants to know what there is, and to ask for one.
export const SegmentsToSee = () => {
  const { removed, isHost, segment, stage } = useView();
  const [seen, setSeen] = useState<Segment | null>(null);
  if (isHost || segment !== "idle" || stage !== null) return null;
  return (
    <section className={styles.segments}>
      <div>
        <h2 className={styles.title}>وش نلعب؟</h2>
        <p className={styles.note}>اضغط الفقرة وتشوف طريقتها، وقل للمدير وش تبي</p>
      </div>
      {groupsWithout(removed).map(({ group, segments }) => (
        <section key={group} className={styles.group}>
          <GroupHead group={group} note={GROUP_NOTE[group]} />
          <ul className={cards.list}>
            {segments.map(one => (
              <li key={one} data-segment={one}>
                <button type="button" className={cards.choice} onClick={() => setSeen(one)}>
                  <SegmentFace segment={one} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {seen !== null && <AboutSegment key={seen} segment={seen} onClose={() => setSeen(null)} />}
    </section>
  );
};
