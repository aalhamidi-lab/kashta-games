import { useState } from "react";

import { PeoplePanel } from "#web/host/people-panel.tsx";
import { ScreenPanel } from "#web/host/screen-panel.tsx";
import { SettingsPanel } from "#web/host/settings-panel.tsx";
import { TitlePanel } from "#web/host/title-panel.tsx";
import { useTable } from "#web/table/use-table.ts";
import { Sheet } from "#web/ui/sheet.tsx";
import { Tabs } from "#web/ui/tabs.tsx";

const TABS = [
  { value: "people", label: "اللاعبين" },
  { value: "settings", label: "الإعدادات" },
  { value: "screen", label: "الشاشة" },
  { value: "title", label: "اللعبة" },
] as const;

type Tab = (typeof TABS)[number]["value"];

interface ManageSheetProps {
  first?: Tab;
  onClose: () => void;
}

export const ManageSheet = ({ first = "people", onClose }: ManageSheetProps) => {
  const { isSolo } = useTable();
  const [tab, setTab] = useState<Tab>(first);
  // why: a game on one phone alone has no link, so no other screen can open it.
  const tabs = TABS.filter(({ value }) => !isSolo || value !== "screen");
  return (
    <Sheet title="إدارة اللعبة" onClose={onClose}>
      <Tabs label="أقسام الإدارة" tabs={tabs} current={tab} onChange={setTab} />
      {tab === "people" && <PeoplePanel />}
      {tab === "settings" && <SettingsPanel />}
      {tab === "screen" && <ScreenPanel />}
      {tab === "title" && <TitlePanel />}
    </Sheet>
  );
};
