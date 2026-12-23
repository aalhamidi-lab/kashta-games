import { useState } from "react";

import { PeoplePanel } from "#web/host/people-panel.tsx";
import { SettingsPanel } from "#web/host/settings-panel.tsx";
import { TitlePanel } from "#web/host/title-panel.tsx";
import { Sheet } from "#web/ui/sheet.tsx";
import { Tabs } from "#web/ui/tabs.tsx";

const TABS = [
  { value: "people", label: "اللاعبين" },
  { value: "settings", label: "الإعدادات" },
  { value: "title", label: "اللعبة" },
] as const;

type Tab = (typeof TABS)[number]["value"];

export const ManageSheet = ({ onClose }: { onClose: () => void }) => {
  const [tab, setTab] = useState<Tab>("people");
  return (
    <Sheet title="إدارة اللعبة" onClose={onClose}>
      <Tabs label="أقسام الإدارة" tabs={TABS} current={tab} onChange={setTab} />
      {tab === "people" && <PeoplePanel />}
      {tab === "settings" && <SettingsPanel />}
      {tab === "title" && <TitlePanel />}
    </Sheet>
  );
};
