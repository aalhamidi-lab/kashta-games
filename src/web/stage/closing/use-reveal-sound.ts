import { useEffect } from "react";

import { playCue } from "#web/sound/cues.ts";
import { useTable } from "#web/table/use-table.ts";

// why: whoever comes back to an average that has been out for a while has nothing new to hear.
export const useRevealSound = () => {
  const { subscribe, getState } = useTable();
  useEffect(() => {
    const isOut = () => {
      const stage = getState().view?.stage;
      return stage?.kind === "closing" && stage.average !== null;
    };
    const last = { wasOut: isOut() };
    return subscribe(() => {
      const isOutNow = isOut();
      if (isOutNow && !last.wasOut) playCue("right");
      last.wasOut = isOutNow;
    });
  }, [subscribe, getState]);
};
