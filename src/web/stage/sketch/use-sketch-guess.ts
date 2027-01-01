import { useEffect, useState, type SyntheticEvent } from "react";

import type { SketchView } from "#game/index.ts";
import { playCue } from "#web/sound/cues.ts";
import { useAct, useTable } from "#web/table/use-table.ts";
import { hush, say } from "#web/ui/notices.ts";

const TRY_AGAIN = "مو هي، جرّب غيرها";

export const useSketchGuess = ({ id: game, no }: SketchView, person: string) => {
  const { now, getState } = useTable();
  const act = useAct();
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  // why: "try another" must not stay above the word once it is out.
  useEffect(() => () => hush(TRY_AGAIN), []);

  const send = async () => {
    setIsSending(true);
    playCue("send");
    setText("");
    const refusal = await act({ type: "guessSketch", game, no, person, text: text.trim(), at: now() });
    setIsSending(false);
    if (refusal !== null) return;
    const stage = getState().view?.stage;
    const isStill = stage?.kind === "sketch" && stage.no === no && stage.step === "drawing";
    if (isStill && !stage.found.includes(person)) say(TRY_AGAIN, "wrong");
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (text.trim() !== "" && !isSending) void send();
  };
  return { text, setText, submit, isSending };
};
