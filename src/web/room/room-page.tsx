import { GameScreen } from "#web/room/game-screen.tsx";
import { LinkProblem } from "#web/room/link-problem.tsx";
import { useLiveTable } from "#web/room/use-live-table.ts";
import { isProblem } from "#web/table/table.ts";
import { TableContext } from "#web/table/use-table.ts";
import { Loading } from "#web/ui/loading.tsx";

export const RoomPage = ({ code }: { code: string }) => {
  const { table, link, hasView } = useLiveTable(code);
  if (isProblem(link)) return <LinkProblem link={link} />;
  return hasView ? (
    <TableContext value={table}>
      <GameScreen />
    </TableContext>
  ) : (
    <Loading isSlow={link === "weak"} />
  );
};
