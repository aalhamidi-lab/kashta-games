import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";
import { useTable } from "#web/table/use-table.ts";

// what: a pop for whoever comes in while the screen waits for the game to start.
export const useArrivalSound = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    const count = () => (getState().view?.people ?? []).filter(({ isGone }) => !isGone).length;
    const crowd = { before: count() };
    return subscribe(() => {
      const after = count();
      if (after > crowd.before) playCue("pop");
      crowd.before = after;
    });
  }, [subscribe, getState]);
};
