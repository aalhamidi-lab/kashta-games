import { useEffect, useRef } from "react";

import type { GameView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useView } from "#web/table/use-table.ts";

const crownedAt = ({ stage }: GameView) => (stage?.kind === "closing" ? stage.calledAt : null);

// what: the sound that brings the winner out. A table without points has no winner to cheer for.
export const useCeremony = () => {
  const view = useView();
  const crowned = crownedAt(view);
  const hasWinner = view.people.some(({ points, isGone }) => points > 0 && !isGone);
  // why: whoever opens the page when the winner is out already has nothing new to hear.
  const last = useRef(crowned);
  useEffect(() => {
    const isNew = crowned !== null && crowned !== last.current;
    last.current = crowned;
    if (isNew) playCue(hasWinner ? "win" : "shaker");
  }, [crowned, hasWinner]);
};
