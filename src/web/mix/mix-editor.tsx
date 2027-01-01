import type { Segment } from "#game/index.ts";
import { counted, MINUTES } from "#web/copy/arabic.ts";
import { GROUP_NAME, groupsWithout, SEGMENT_NAME } from "#web/copy/segments.ts";
import { MixRow } from "#web/mix/mix-row.tsx";
import type { Mixing } from "#web/mix/use-mix.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Select } from "#web/ui/select.tsx";
import { useFromTop } from "#web/ui/use-from-top.ts";

import styles from "#web/mix/mix.module.css";

interface MixEditorProps {
  mixing: Mixing;
  segments: Segment[];
}

export const MixEditor = ({ mixing, segments }: MixEditorProps) => {
  const top = useFromTop();
  const { removed } = useView();
  const { total, isShort, hasFillers, add, keep, startOver, isKept } = mixing;
  const free = groupsWithout([...removed, ...segments]);
  const pick = (value: string) => {
    const segment = free.flatMap(group => group.segments).find(one => one === value);
    if (segment !== undefined) add(segment);
  };
  return (
    <div ref={top} className={styles.form}>
      <p className={styles.total}>{`${counted(total, MINUTES)} تقريبًا`}</p>
      {isShort && <p className={styles.short}>هذا كل اللي يناسب جوّكم وعددكم. تقدر تزيد من «أضف فقرة»</p>}
      {hasFillers && <p className={styles.short}>فقرات الضحك ما غطّت وقتكم، فكمّلنا لكم من الحماس</p>}
      <p className={styles.hint}>اضغط أي فقرة تعرف طريقتها وتشوف شكلها</p>
      <ol className={styles.rows} aria-label="ترتيب الفقرات">
        {segments.map((segment, place) => (
          <MixRow key={segment} mixing={mixing} segment={segment} place={place} />
        ))}
      </ol>
      <Select
        label="أضف فقرة"
        value=""
        options={[{ value: "", label: "اختر فقرة…" }]}
        groups={free.map(group => ({
          name: GROUP_NAME[group.group],
          options: group.segments.map(segment => ({ value: segment, label: SEGMENT_NAME[segment] })),
        }))}
        onChange={pick}
      />
      <div className={styles.ends}>
        <Button tone="mist" onClick={startOver}>
          خلطة ثانية
        </Button>
        {isKept && (
          <Button tone="mist" onClick={() => keep([])}>
            بدون خلطة
          </Button>
        )}
      </div>
      <div className={styles.keep}>
        <Button tone="sun" size="big" isWide disabled={segments.length === 0} onClick={() => keep(segments)}>
          اعتمد الخلطة
        </Button>
      </div>
    </div>
  );
};
