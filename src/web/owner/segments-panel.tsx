import { PLAYABLE, type Segment } from "#game/index.ts";
import { GROUP_NAME, groupsWithout, SEGMENT_NAME } from "#web/copy/segments.ts";
import { bringBack, removeSegment } from "#web/owner/owner-api.ts";
import { SegmentRow } from "#web/owner/segment-row.tsx";
import type { Change } from "#web/owner/use-owner.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";
import { GroupHead } from "#web/ui/group-head.tsx";
import { StepButton } from "#web/ui/step-button.tsx";

import page from "#web/owner/owner.module.css";
import styles from "#web/owner/segments-panel.module.css";

interface SegmentsPanelProps {
  removed: Segment[];
  change: Change;
}

export const SegmentsPanel = ({ removed, change }: SegmentsPanelProps) => {
  const groups = groupsWithout(removed);
  const isLast = removed.length === PLAYABLE.length - 1;
  const restore = (segment: Segment) => void change(() => bringBack(segment), `رجعت «${SEGMENT_NAME[segment]}» للعبة`);
  const remove = (segment: Segment) =>
    void change(() => removeSegment(segment), `انحذفت «${SEGMENT_NAME[segment]}»، وتلقاها في الفقرات المحذوفة`);
  return (
    <section className={page.panel}>
      {removed.length > 0 && (
        <section aria-label={GROUP_NAME.removed} className={styles.group}>
          <GroupHead group="removed" note="ما تطلع في أي لعبة، وكلامها محفوظ. رجّعها متى ما تبي" />
          <ul>
            {removed.map(segment => (
              <SegmentRow key={segment} segment={segment}>
                <StepButton tone="sun" size="small" meaning={removed.join(" ")} onPress={() => restore(segment)}>
                  رجّعها
                </StepButton>
              </SegmentRow>
            ))}
          </ul>
        </section>
      )}
      {groups.map(({ group, segments }) => (
        <section key={group} aria-label={GROUP_NAME[group]} className={styles.group}>
          <GroupHead group={group} note={isLast ? "آخر فقرة في اللعبة، فما تنحذف" : "تطلع في اللعبة الحين"} />
          <ul>
            {segments.map(segment => (
              <SegmentRow key={segment} segment={segment}>
                {PLAYABLE.includes(segment) && (
                  <ConfirmButton size="small" question="أكيد؟" disabled={isLast} onConfirm={() => remove(segment)}>
                    احذفها
                  </ConfirmButton>
                )}
              </SegmentRow>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
};
