import { useState, type SyntheticEvent } from "react";

import type { FunnyView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct } from "#web/table/use-table.ts";

export const useEnding = ({ id: game, no }: FunnyView, person: string) => {
  const act = useAct();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const send = async () => {
    setIsSending(true);
    playCue("send");
    await act({ type: "writeEnding", game, no, person, text: text.trim() });
    setIsSending(false);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() !== "" && !isSending) void send();
  };
  return { text, setText, submit, isSending };
};
