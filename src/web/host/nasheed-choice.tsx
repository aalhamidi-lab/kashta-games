import type { Settings, SettingsPatch } from "#game/index.ts";
import { Chips } from "#web/ui/chips.tsx";

interface NasheedChoiceProps {
  settings: Pick<Settings, "hasNasheed" | "hasNasheedInPlay">;
  onChange: (patch: SettingsPatch) => void;
}

const onOff = (isOn: boolean, onPress: (isOn: boolean) => void) => [
  { key: "on", label: "شغّال", isOn, onPress: () => onPress(true) },
  { key: "off", label: "موقّف", isOn: !isOn, onPress: () => onPress(false) },
];

export const NasheedChoice = ({ settings: { hasNasheed, hasNasheedInPlay }, onChange }: NasheedChoiceProps) => (
  <>
    <Chips label="النشيد في البداية وبين الفقرات" chips={onOff(hasNasheed, isOn => onChange({ hasNasheed: isOn }))} />
    {hasNasheed && (
      <Chips
        label="النشيد وقت اللعب بصوت منخفض، في «افقع البالون» و«اجلد ربعك» و«وين الدولة؟»"
        chips={onOff(hasNasheedInPlay, isOn => onChange({ hasNasheedInPlay: isOn }))}
      />
    )}
  </>
);
