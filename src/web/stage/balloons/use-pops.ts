import { useState } from "react";

import type { BalloonsView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useTable } from "#web/table/use-table.ts";

// what: "free" is a wrong one that cost nothing, because there was nothing to take.
export type Outcome = "popped" | "right" | "wrong" | "free";

const outcomeIn = ({ mine }: BalloonsView, place: number) => {
  const popped = mine.find(({ balloon }) => balloon === place);
  if (popped === undefined) return null;
  if (popped.isRight) return "right";
  return popped.points === 0 ? "free" : "wrong";
};

// why: a balloon bursts under the finger at once, and whether it was a right one comes when the game answers.
export const usePops = (ask: BalloonsView) => {
  const { act, now, getState } = useTable();
  const [tapped, setTapped] = useState<readonly number[]>([]);

  const pop = async (balloon: number) => {
    setTapped(all => [...all, balloon]);
    playCue("burst");
    // why: a refusal is not put in words here, because the next balloon matters more than the news.
    await act({ type: "pop", ask: ask.id, balloon, at: now() });
    const stage = getState().view?.stage;
    const latest = stage?.kind === "round" ? stage.ask : null;
    if (latest?.kind !== "balloons" || latest.id !== ask.id) return;
    if (latest.mine.some(popped => popped.balloon === balloon && !popped.isRight)) playCue("wrong");
  };
  const outcomeOf = (place: number): Outcome | null =>
    outcomeIn(ask, place) ?? (tapped.includes(place) ? "popped" : null);
  return { pop: (balloon: number) => void pop(balloon), outcomeOf };
};
