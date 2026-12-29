import { useState } from "react";

import type { BombView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";
import { useSinglePress } from "#web/ui/use-single-press.ts";

export const useBomb = ({ id: game, turn, question, picked }: BombView) => {
  const act = useAct();
  const { now } = useTable();
  const pressOnce = useSinglePress();
  const [pressed, setPressed] = useState<{ turn: number; option: number } | null>(null);
  const mine = picked ?? (pressed?.turn === turn ? pressed.option : null);

  const answer = (option: number) =>
    pressOnce(() => {
      if (question === null || mine !== null) return;
      playCue("tap");
      setPressed({ turn, option });
      void act({ type: "answerBomb", game, turn, option, at: now() }).then(refusal => {
        if (refusal !== null) setPressed(null);
      });
    });
  return { mine, answer };
};
