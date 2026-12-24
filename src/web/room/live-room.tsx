import type { ReactNode } from "react";

import { useLiveTable } from "#web/room/use-live-table.ts";
import { isProblem, type Problem } from "#web/table/table.ts";
import { TableContext } from "#web/table/use-table.ts";
import { Loading } from "#web/ui/loading.tsx";

interface LiveRoomProps {
  code: string;
  isScreen?: boolean;
  children: ReactNode;
  whenLost: (link: Problem) => ReactNode;
}

// what: goes into a game by its code, and shows what is inside as soon as the game has arrived.
export const LiveRoom = ({ code, isScreen = false, children, whenLost }: LiveRoomProps) => {
  const { table, link, hasView } = useLiveTable(code, isScreen);
  if (isProblem(link)) return whenLost(link);
  return hasView ? <TableContext value={table}>{children}</TableContext> : <Loading isSlow={link === "weak"} />;
};
