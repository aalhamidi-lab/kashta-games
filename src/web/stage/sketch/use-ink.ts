import { useSyncExternalStore } from "react";

import { NO_DRAWING } from "#protocol/ink.ts";
import { useTable } from "#web/table/use-table.ts";

// what: the lines on this paper, and none while those of an earlier one are still here.
export const useInk = (paper: string) => {
  const { ink } = useTable();
  const drawing = useSyncExternalStore(ink.subscribe, ink.get);
  return drawing.paper === paper ? drawing.lines : NO_DRAWING.lines;
};
