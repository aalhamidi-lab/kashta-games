import { useState } from "react";

import type { Command } from "#game/index.ts";
import { lapsCutBy } from "#web/host/laps-cut.ts";
import { useAct, useView } from "#web/table/use-table.ts";

// what: does what the host asked for, but asks first when some have not had their turn yet.
export const useLeave = () => {
  const view = useView();
  const act = useAct();
  const [leaving, setLeaving] = useState<Command | null>(null);
  const isCut = (command: Command) => lapsCutBy(view, command).length > 0;
  const leave = (command: Command) => {
    if (isCut(command)) setLeaving(command);
    else void act(command);
  };
  return { leaving, leave, isCut, stay: () => setLeaving(null) };
};
