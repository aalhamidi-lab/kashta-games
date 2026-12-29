import { useEffect, useRef, useState } from "react";

import type { RecallView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";

// what: the pictures this phone has marked as seen, until it sends them once and for all.
export const useRecall = ({ id, mine, isClosing }: Pick<RecallView, "id" | "mine" | "isClosing">) => {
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
    playCue("send");
    await act({ type: "recall", ask: id, options: chosen, at: now() });
    setIsSending(false);
  };

  const latest = useRef({ mine, chosen, isSending, confirm });
  useEffect(() => {
    latest.current = { mine, chosen, isSending, confirm };
  });
  // why: whoever marked pictures and had no time left to press has still answered.
  useEffect(() => {
    if (!isClosing) return undefined;
    const sending = window.setTimeout(() => {
      const { mine: sent, chosen: marked, isSending: isOnItsWay, confirm: send } = latest.current;
      if (sent === null && marked.length > 0 && !isOnItsWay) void send();
    });
    return () => window.clearTimeout(sending);
  }, [isClosing]);
  return { chosen, toggle, confirm, isSending };
};
