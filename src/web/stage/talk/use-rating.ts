import { useState } from "react";

import type { TurnView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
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
    playCue("tick");
    setTapped(value);
    void act(mode === "table" ? { type: "judge", turn: turn.id, value } : { type: "rate", turn: turn.id, value });
  };
  const rated = new Set(turn.rated);
  const raters = people
    .filter(({ id }) => turn.raters.includes(id) || rated.has(id))
    .map(({ id, face, name }) => ({ id, face, name, hasRated: rated.has(id) }));
  return { mode, value: tapped ?? turn.myRating, choose, raters };
};
