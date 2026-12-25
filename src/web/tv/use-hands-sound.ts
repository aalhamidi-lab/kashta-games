import { useEffect } from "react";

import type { GameView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useTable } from "#web/table/use-table.ts";

const handsIn = (view: GameView | null) => {
  const stage = view?.stage;
  return stage?.kind === "round" && stage.ask.kind === "same" ? stage.ask.alike.length : 0;
};

// what: a pop for every hand that goes up.
export const useHandsSound = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    const hands = { before: handsIn(getState().view) };
    return subscribe(() => {
      const after = handsIn(getState().view);
      if (after > hands.before) playCue("pop");
      hands.before = after;
    });
  }, [subscribe, getState]);
};
