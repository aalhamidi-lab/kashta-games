import { useState, type SyntheticEvent } from "react";

import { LONGEST_CODE, tidyCode } from "#protocol/codes.ts";
import { changeCode, RequestError } from "#web/api.ts";
import { codeProblem } from "#web/copy/codes.ts";
import { requestText } from "#web/copy/messages.ts";
import { useTableState } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

type Answer = { kind: "problem"; text: string } | { kind: "taken"; code: string; other: string } | { kind: "yours" };

const TWO_DIGITS = 100;

const another = (code: string) => {
  const word = code.replace(/\d+$/, "").slice(0, LONGEST_CODE - 2);
  const digits = String(Math.floor(Math.random() * TWO_DIGITS)).padStart(2, "0");
  // why: a code of digits alone has no word in it to begin with.
  return `${word === "" ? "MILH" : word}${digits}`;
};

const answerFor = (reason: string, code: string): Answer => {
  if (reason === "codeTaken") return { kind: "taken", code, other: another(code) };
  if (reason === "codeOfYours") return { kind: "yours" };
  return { kind: "problem", text: requestText(reason) };
};

export const useChangeCode = (onDone: () => void) => {
  const { code: current } = useTableState();
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [isSending, setIsSending] = useState(false);

  const type = (typed: string) => {
    setText(typed);
    setAnswer(null);
  };

  const ask = async (wanted: string, isClosingOld: boolean) => {
    const problem = codeProblem(wanted);
    if (problem !== null) {
      setAnswer({ kind: "problem", text: problem });
      return;
    }
    const code = tidyCode(wanted);
    setText(code);
    setIsSending(true);
    try {
      await changeCode(current, code, isClosingOld);
      say(`صار الرمز ${code}`, "done");
      onDone();
    } catch (error) {
      setAnswer(answerFor(error instanceof RequestError ? error.reason : "unknown", code));
      setIsSending(false);
    }
  };

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void ask(text, false);
  };
  return { text, type, answer, submit, ask, isSending };
};
