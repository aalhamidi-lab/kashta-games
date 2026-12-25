import { useState } from "react";

import type { SurePoints, SureView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

export const useSure = ({ id, mySure }: SureView) => {
  const { now } = useTable();
  const act = useAct();
  const [tapped, setTapped] = useState<number | null>(null);
  const said = mySure ?? tapped;

  const say = async (points: SurePoints) => {
    if (said !== null) return;
    setTapped(points);
    playCue("tap");
    const refusal = await act({ type: "sure", ask: id, points, at: now() });
    if (refusal !== null) setTapped(null);
  };
  return { said, say };
};
