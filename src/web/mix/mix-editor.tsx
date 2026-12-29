import { PLAYABLE, type Segment } from "#game/index.ts";
import { counted, MINUTES } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { MixRow } from "#web/mix/mix-row.tsx";
import type { Mixing } from "#web/mix/use-mix.ts";
import { useView } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Select } from "#web/ui/select.tsx";

import styles from "#web/mix/mix.module.css";

interface MixEditorProps {
  mixing: Mixing;
  segments: Segment[];
}

export const MixEditor = ({ mixing, segments }: MixEditorProps) => {
  const { removed } = useView();
  const { total, isShort, add, keep, startOver, isKept } = mixing;
  const free = [...PLAYABLE, "closing" as const].filter(one => !segments.includes(one) && !removed.includes(one));
  const pick = (value: string) => {
    const segment = free.find(one => one === value);
    if (segment !== undefined) add(segment);
  };
  return (
    <div className={styles.form}>
      <p className={styles.total}>{`${counted(total, MINUTES)} تقريبًا`}</p>
      {isShort && <p className={styles.short}>هذا كل اللي يناسب مزاجكم وعددكم. تقدر تزيد من «أضف فقرة»</p>}
      <ol className={styles.rows} aria-label="ترتيب الفقرات">
        {segments.map((segment, place) => (
          <MixRow key={segment} mixing={mixing} segment={segment} place={place} />
        ))}
      </ol>
      <Select
        label="أضف فقرة"
        value=""
        options={[
          { value: "", label: "اختر فقرة…" },
          ...free.map(segment => ({ value: segment, label: SEGMENT_NAME[segment] })),
        ]}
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
