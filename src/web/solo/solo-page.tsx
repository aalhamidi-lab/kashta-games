import { GameScreen } from "#web/room/game-screen.tsx";
import { useSoloTable } from "#web/solo/use-solo-table.ts";
import { TableContext } from "#web/table/use-table.ts";
import { Loading } from "#web/ui/loading.tsx";

export const SoloPage = () => {
  const table = useSoloTable();
  return table === null ? (
    <Loading />
  ) : (
    <TableContext value={table}>
      <GameScreen />
    </TableContext>
  );
};
