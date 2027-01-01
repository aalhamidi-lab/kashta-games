import { useState, type SyntheticEvent } from "react";

import type { DialView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct } from "#web/table/use-table.ts";

export const useHint = ({ id: game, no }: DialView) => {
  const act = useAct();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const send = async () => {
    setIsSending(true);
    playCue("send");
    await act({ type: "giveHint", game, no, text: text.trim() });
    setIsSending(false);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() !== "" && !isSending) void send();
  };
  return { text, setText, submit, isSending };
};
