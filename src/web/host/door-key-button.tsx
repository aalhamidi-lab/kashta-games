import { useState } from "react";

import { DoorKeySheet } from "#web/host/door-key-sheet.tsx";
import { useTable, useTableState } from "#web/table/use-table.ts";
import { Button } from "#web/ui/button.tsx";
import { Icon } from "#web/ui/icon.tsx";

// what: an evening that should stay among those who were invited can have a number on its door.
export const DoorKeyButton = () => {
  const { isSolo } = useTable();
  const { key } = useTableState();
  const [isOpen, setIsOpen] = useState(false);
  if (isSolo) return null;
  return (
    <>
      <Button tone="mist" size="small" isWide onClick={() => setIsOpen(true)}>
        <Icon name="lock" />
        {key === null ? "رقم سري للدخول" : "الرقم السري شغّال"}
      </Button>
      {isOpen && <DoorKeySheet onClose={() => setIsOpen(false)} />}
    </>
  );
};
