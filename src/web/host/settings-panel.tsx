import type { SettingsPatch } from "#game/index.ts";
import { settingChips } from "#web/host/setting-chips.ts";
import { Stepper } from "#web/host/stepper.tsx";
import { useAct, useView } from "#web/table/use-table.ts";
import { Chips } from "#web/ui/chips.tsx";

export const SettingsPanel = () => {
  const act = useAct();
  const { settings, categories } = useView();
  const change = (patch: SettingsPatch) => void act({ type: "settings", patch });
  return (
    <>
      <Stepper seats={settings.seats} onChange={seats => change({ seats })} />
      {settingChips(settings, categories, change).map(({ label, chips }) => (
        <Chips key={label} label={label} chips={chips} />
      ))}
    </>
  );
};
