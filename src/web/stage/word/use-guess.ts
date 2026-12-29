import { useEffect, useState, type SyntheticEvent } from "react";

import type { WordView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";
import { hush, say } from "#web/ui/notices.ts";

const TRY_AGAIN = "مو هي، جرّب مرة ثانية";

export const useGuess = ({ id }: WordView) => {
  const { now, getState } = useTable();
  const act = useAct();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  // why: this goes away with the last try or with the answer, and "try again" must not stay above either.
  useEffect(() => () => hush(TRY_AGAIN), []);

  const send = async () => {
    setIsSending(true);
    playCue("send");
    // why: the next word may be on its way into the box before the answer to this one is here.
    setText("");
    const refusal = await act({ type: "guess", ask: id, text: text.trim(), at: now() });
    setIsSending(false);
    if (refusal !== null) {
      setText(next => (next === "" ? text : next));
      return;
    }
    const stage = getState().view?.stage;
    const ask = stage?.kind === "round" ? stage.ask : null;
    const isWrong = ask?.kind === "word" && ask.id === id && !ask.isMineRight;
    if (!isWrong) return;
    if (ask.triesLeft > 0) say(TRY_AGAIN, "wrong");
    else playCue("wrong");
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() !== "" && !isSending) void send();
  };
  return { text, setText, submit, isSending };
};
