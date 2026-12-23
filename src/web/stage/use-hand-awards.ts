import { useState } from "react";

import { playCue } from "#web/sound/cues.ts";
import { useAct, useView } from "#web/table/use-table.ts";

// why: a finger that lands twice must not give twenty, so each name gives once for each question.
export const useHandAwards = () => {
  const act = useAct();
  const { people, isHost, lastAward } = useView();
  const [given, setGiven] = useState<string[]>([]);
  const guests = people
    .filter(({ hasPhone, isGone }) => !hasPhone && !isGone)
    .map(({ id, name, face }) => ({ id, name, face, isGiven: given.includes(id) }));

  const give = (person: string) => {
    playCue("right");
    setGiven([...given, person]);
    void act({ type: "award", person });
  };
  const canTakeBack = given.length > 0 && lastAward?.person === given.at(-1);
  const takeBack = () => {
    setGiven(given.slice(0, -1));
    void act({ type: "undo" });
  };
  return { guests: isHost ? guests : [], give, takeBack: canTakeBack ? takeBack : null };
};
