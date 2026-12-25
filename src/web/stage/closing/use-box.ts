import { useState } from "react";

import type { ClosingView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct } from "#web/table/use-table.ts";

// what: the box that this phone pressed, shown at once while the press travels to the table.
export const useBox = ({ id, box }: Pick<ClosingView, "id" | "box">) => {
  const act = useAct();
  const [pressed, setPressed] = useState<number | null>(null);
  const open = async (chosen: number) => {
    if (box !== null || pressed !== null) return;
    setPressed(chosen);
    playCue("tap");
    const refusal = await act({ type: "openBox", evening: id, box: chosen });
    if (refusal !== null) setPressed(null);
  };
  return { shaking: box === null ? pressed : null, open };
};
