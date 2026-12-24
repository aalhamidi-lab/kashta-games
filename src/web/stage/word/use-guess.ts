import { useState, type SyntheticEvent } from "react";

import type { WordView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

export const useGuess = ({ id }: WordView) => {
  const { now, getState } = useTable();
  const act = useAct();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const send = async () => {
    setIsSending(true);
    const refusal = await act({ type: "guess", ask: id, text: text.trim(), at: now() });
    setIsSending(false);
    if (refusal !== null) return;

    setText("");
    const stage = getState().view?.stage;
    const ask = stage?.kind === "round" ? stage.ask : null;
    const isWrong = ask?.kind === "word" && ask.id === id && !ask.isMineRight;
    if (!isWrong) return;
    playCue("wrong");
    say("مو هي، جرّب مرة ثانية");
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() !== "" && !isSending) void send();
  };
  return { text, setText, submit, isSending };
};
