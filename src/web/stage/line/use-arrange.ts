import { useState } from "react";

import type { LineView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

// what: a line may repeat a word, so each tile is known by its place and not by its text.
export const numbered = (tiles: string[]) => tiles.map((word, tile) => ({ word, tile }));

export const useArrange = ({ id, tiles }: Pick<LineView, "id" | "tiles">) => {
  const { now } = useTable();
  const act = useAct();
  const [order, setOrder] = useState<number[]>([]);
  const [isSending, setIsSending] = useState(false);
  const pool = numbered(tiles).filter(({ tile }) => !order.includes(tile));
  const chosen = order.map(tile => ({ word: tiles[tile] ?? "", tile }));

  const add = (tile: number) => {
    playCue("tap");
    setOrder(before => (before.includes(tile) ? before : [...before, tile]));
  };
  const takeBack = (tile: number) => setOrder(before => before.filter(placed => placed !== tile));
  const confirm = async () => {
    setIsSending(true);
    playCue("send");
    await act({ type: "arrange", ask: id, order, at: now() });
    setIsSending(false);
  };
  return { pool, chosen, add, takeBack, confirm, isReady: pool.length === 0 && !isSending };
};
