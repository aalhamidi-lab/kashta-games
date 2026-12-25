import { useState } from "react";

import type { RecallView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

// what: the pictures this phone has marked as seen, until it sends them once and for all.
export const useRecall = ({ id }: Pick<RecallView, "id">) => {
  const { now } = useTable();
  const act = useAct();
  const [chosen, setChosen] = useState<number[]>([]);
  const [isSending, setIsSending] = useState(false);

  const toggle = (option: number) => {
    playCue("tap");
    setChosen(before => (before.includes(option) ? before.filter(one => one !== option) : [...before, option]));
  };
  const confirm = async () => {
    setIsSending(true);
    await act({ type: "recall", ask: id, options: chosen, at: now() });
    setIsSending(false);
  };
  return { chosen, toggle, confirm, isSending };
};
