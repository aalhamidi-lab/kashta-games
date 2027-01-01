import { counted, type CountedNoun } from "#web/copy/arabic.ts";
import { MIX_NAME } from "#web/mix/moods.ts";
import { useView } from "#web/table/use-table.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/ui/link-strip.module.css";

const LEFT: CountedNoun = { one: "فقرة وحدة", two: "فقرتين", few: "فقرات", many: "فقرة" };

export const MixStrip = ({ onOpen }: { onOpen: () => void }) => {
  const { rest } = useView().plan;
  return (
    <button type="button" className={styles.strip} onClick={onOpen}>
      <Icon name="mix" />
      <strong>{MIX_NAME}</strong>
      <span>
        {rest.length === 0
          ? "قل لنا كم وقتكم ووش جو اللمّة، ونرتّب لكم الفقرات"
          : `باقي ${counted(rest.length, LEFT)}، عدّلها على كيفك`}
      </span>
    </button>
  );
};
