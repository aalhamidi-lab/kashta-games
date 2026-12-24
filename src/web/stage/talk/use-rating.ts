import { useState } from "react";

import type { TurnView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { ratersIn } from "#web/stage/talk/turn-parts.ts";
import { useAct, useView } from "#web/table/use-table.ts";

type Mode = "mine" | "table" | "watch";

const modeFor = ({ raters, speaker }: TurnView, me: string | null, isHost: boolean): Mode => {
  if (raters.length === 0) return isHost ? "table" : "watch";
  return me !== null && me !== speaker ? "mine" : "watch";
};

export const useRating = (turn: TurnView) => {
  const { people, me, isHost } = useView();
  const act = useAct();
  const [tapped, setTapped] = useState<number | null>(null);
  const mode = modeFor(turn, me, isHost);

  const choose = (value: number) => {
    playCue("tap");
    setTapped(value);
    void act(mode === "table" ? { type: "judge", turn: turn.id, value } : { type: "rate", turn: turn.id, value });
  };
  return { mode, value: tapped ?? turn.myRating, choose, raters: ratersIn(turn, people) };
};
