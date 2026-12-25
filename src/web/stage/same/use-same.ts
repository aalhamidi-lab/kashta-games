import { useState } from "react";

import type { SameView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

// what: what this phone says of itself, and the hands that the host puts up for whoever has no phone.
export const useSame = ({ id, mine, alike }: SameView) => {
  const { now } = useTable();
  const act = useAct();
  const [tapped, setTapped] = useState<boolean | null>(null);
  const isMe = mine ?? tapped;

  const say = async (isSame: boolean) => {
    if (isMe !== null) return;
    setTapped(isSame);
    playCue(isSame ? "pop" : "tap");
    const refusal = await act({ type: "same", ask: id, isMe: isSame, at: now() });
    if (refusal !== null) setTapped(null);
  };
  const raise = (person: string) => {
    const isUp = !alike.includes(person);
    playCue(isUp ? "pop" : "tap");
    void act({ type: "raise", ask: id, person, isUp });
  };
  return { isMe, say, raise };
};
