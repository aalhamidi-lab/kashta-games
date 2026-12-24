import type { SettingsPatch } from "#game/index.ts";
import { Chips } from "#web/ui/chips.tsx";

interface NasheedChoiceProps {
  isOn: boolean;
  onChange: (patch: SettingsPatch) => void;
}

export const NasheedChoice = ({ isOn, onChange }: NasheedChoiceProps) => (
  <Chips
    label="النشيد في البداية وبين الفقرات"
    chips={[
      { key: "on", label: "شغّال", isOn, onPress: () => onChange({ hasNasheed: true }) },
      { key: "off", label: "موقّف", isOn: !isOn, onPress: () => onChange({ hasNasheed: false }) },
    ]}
  />
);
