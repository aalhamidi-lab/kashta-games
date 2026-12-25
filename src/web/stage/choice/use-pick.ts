import { useState } from "react";

import type { ChoiceView, ClueView, MatesView, MazeView, SureView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

// why: the tap shows at once and its own time goes with it, so a slow connection neither feels slow nor costs the race.
export const usePick = ({ id, mine }: ChoiceView | ClueView | MatesView | MazeView | SureView) => {
  const { now } = useTable();
  const act = useAct();
  const [tapped, setTapped] = useState<number | null>(null);
  const picked = mine ?? tapped;

  const pick = async (option: number) => {
    if (picked !== null) return;
    setTapped(option);
    playCue("tap");
    const refusal = await act({ type: "answer", ask: id, option, at: now() });
    if (refusal !== null) setTapped(null);
  };
  return { picked, pick };
};
