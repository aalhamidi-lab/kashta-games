import { useState } from "react";

import type { HuntView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { useTable } from "#web/table/use-table.ts";

// what: "free" is a wrong one that cost nothing, because there was nothing to take.
export type Outcome = "hit" | "right" | "wrong" | "free";

const CUE = { balloons: "burst", whack: "whack" } as const;

const outcomeIn = ({ mine }: HuntView, place: number) => {
  const hit = mine.find(({ target }) => target === place);
  if (hit === undefined) return null;
  if (hit.isRight) return "right";
  return hit.points === 0 ? "free" : "wrong";
};

// why: what is hit gives way under the finger at once, and whether it was a right one comes when the game answers.
export const useHits = (ask: HuntView) => {
  const { act, now, getState } = useTable();
  const [tapped, setTapped] = useState<readonly number[]>([]);

  const hit = async (target: number) => {
    setTapped(all => [...all, target]);
    playCue(CUE[ask.kind]);
    // why: a refusal is not put in words here, because the next one matters more than the news.
    await act({ type: "hit", ask: ask.id, target, at: now() });
    const stage = getState().view?.stage;
    const latest = stage?.kind === "round" ? stage.ask : null;
    if (latest?.id !== ask.id || !isHuntView(latest)) return;
    if (latest.mine.some(one => one.target === target && !one.isRight)) playCue("wrong");
  };
  const outcomeOf = (place: number): Outcome | null => outcomeIn(ask, place) ?? (tapped.includes(place) ? "hit" : null);
  return { hit: (target: number) => void hit(target), outcomeOf };
};
