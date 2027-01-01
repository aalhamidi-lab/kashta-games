import { useState, type SyntheticEvent } from "react";

import { isKey, KEY_LENGTH, tidyCode } from "#protocol/codes.ts";
import { changeKey, RequestError } from "#web/api.ts";
import { KEY_RULE } from "#web/copy/codes.ts";
import { requestText } from "#web/copy/messages.ts";
import { useTableState } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

const suggestion = () =>
  String(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0)
    .slice(-KEY_LENGTH)
    .padStart(KEY_LENGTH, "0");

export const useDoorKey = (onDone: () => void) => {
  const { code, key: current } = useTableState();
  const [text, setText] = useState(() => current ?? suggestion());
  const [problem, setProblem] = useState("");
  const [isSending, setIsSending] = useState(false);

  const type = (typed: string) => {
    setText(tidyCode(typed));
    setProblem("");
  };

  const change = async (key: string | null) => {
    setIsSending(true);
    try {
      await changeKey(code, key);
      say(key === null ? "انشال الرقم السري" : `صار الرقم السري ${key}`, "done");
      onDone();
    } catch (error) {
      setProblem(requestText(error instanceof RequestError ? error.reason : "unknown"));
      setIsSending(false);
    }
  };

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (isKey(text)) void change(text);
    else setProblem(KEY_RULE);
  };
  const takeOff = () => void change(null);
  return { current, text, type, problem, submit, takeOff, isSending };
};
