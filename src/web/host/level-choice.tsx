import type { Segment } from "#game/index.ts";
import { LEVEL_LABEL, levelHint, LEVELS } from "#web/host/levels.ts";
import { useAct, useView } from "#web/table/use-table.ts";
import { Chips } from "#web/ui/chips.tsx";

import styles from "#web/host/level-choice.module.css";

// what: how hard it gets, asked of the host right where the evening or a round is about to begin.
export const LevelChoice = ({ segment = null }: { segment?: Segment | null }) => {
  const act = useAct();
  const { level } = useView().settings;
  return (
    <div className={styles.level}>
      <Chips
        label={LEVEL_LABEL}
        isEven
        chips={LEVELS.map(({ value, label }) => ({
          key: label,
          label,
          isOn: value === level,
          onPress: () => void act({ type: "settings", patch: { level: value } }),
        }))}
      />
      <p className={styles.hint} role="status">
        {levelHint(level, segment)}
      </p>
    </div>
  );
};
