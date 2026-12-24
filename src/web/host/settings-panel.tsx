import type { SettingsPatch } from "#game/index.ts";
import { NasheedChoice } from "#web/host/nasheed-choice.tsx";
import { SettingGroups } from "#web/host/setting-groups.tsx";
import { Stepper } from "#web/host/stepper.tsx";
import { useAct, useView } from "#web/table/use-table.ts";

export const SettingsPanel = () => {
  const act = useAct();
  const { settings, categories, removed } = useView();
  const change = (patch: SettingsPatch) => void act({ type: "settings", patch });
  return (
    <>
      <Stepper seats={settings.seats} onChange={seats => change({ seats })} />
      <NasheedChoice isOn={settings.hasNasheed} onChange={change} />
      <SettingGroups settings={settings} categories={categories} removed={removed} onChange={change} />
    </>
  );
};
