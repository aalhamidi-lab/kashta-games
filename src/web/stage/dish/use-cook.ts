import { useState } from "react";

import type { DishView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useHasPassed } from "#web/table/use-clock.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

// what: the letter that this phone picks, for its own person or for one who said it out loud.
export const useCook = ({ id, turnAt, endsAt, canCook, isRevealed, isClosing }: DishView) => {
  const { now } = useTable();
  const act = useAct();
  const isOpen = useHasPassed(turnAt);
  const isLate = useHasPassed(endsAt);
  const [picked, setPicked] = useState<{ turnAt: number; letter: string } | null>(null);
  const isPicked = picked?.turnAt === turnAt;
  const canPick = canCook && isOpen && !isLate && !isRevealed && !isClosing && !isPicked;

  const pick = async (letter: string) => {
    if (!canPick) return;
    setPicked({ turnAt, letter });
    playCue("tap");
    const refusal = await act({ type: "letter", ask: id, letter, at: now() });
    if (refusal !== null) setPicked(null);
  };
  return { canPick, picked: isPicked ? picked.letter : null, pick };
};
