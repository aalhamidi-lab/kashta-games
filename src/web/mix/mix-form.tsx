import { arabicNumber } from "#web/copy/arabic.ts";
import { LevelChoice } from "#web/host/level-choice.tsx";
import { MOODS, TIMES } from "#web/mix/moods.ts";
import type { Mixing } from "#web/mix/use-mix.ts";
import { Button } from "#web/ui/button.tsx";
import { Chips } from "#web/ui/chips.tsx";
import { IconButton } from "#web/ui/icon-button.tsx";
import { useFromTop } from "#web/ui/use-from-top.ts";

import level from "#web/host/level-choice.module.css";
import stepper from "#web/host/stepper.module.css";
import styles from "#web/mix/mix.module.css";

export const MixForm = ({ mixing }: { mixing: Mixing }) => {
  const top = useFromTop();
  const { wish, setMinutes, setMood, addPeople, canHaveFewer, canHaveMore, mix } = mixing;
  return (
    <div ref={top} className={styles.form}>
      <Chips
        label="كم وقتكم؟"
        isEven
        chips={TIMES.map(({ minutes, label }) => ({
          key: label,
          label,
          isOn: minutes === wish.minutes,
          onPress: () => setMinutes(minutes),
        }))}
      />
      <div className={level.level}>
        <Chips
          label="وش جو اللمّة؟"
          isEven
          chips={MOODS.map(({ mood, label }) => ({
            key: mood,
            label,
            isOn: mood === wish.mood,
            onPress: () => setMood(mood),
          }))}
        />
        <p className={level.hint} role="status">
          {MOODS.find(({ mood }) => mood === wish.mood)?.hint}
        </p>
      </div>
      <LevelChoice />
      <div role="group" aria-label="كم شخص" className={stepper.stepper}>
        <span className={stepper.label}>كم شخص؟</span>
        <span className={stepper.control}>
          <IconButton icon="minus" label="نقّص" tone="mist" disabled={!canHaveFewer} onClick={() => addPeople(-1)} />
          <output className={stepper.value}>{arabicNumber(wish.count)}</output>
          <IconButton icon="plus" label="زوّد" tone="mist" disabled={!canHaveMore} onClick={() => addPeople(1)} />
        </span>
      </div>
      <Button tone="sun" size="big" isWide onClick={mix}>
        اخلطها
      </Button>
    </div>
  );
};
