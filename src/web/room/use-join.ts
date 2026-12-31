import { useState, type SyntheticEvent } from "react";
import * as v from "valibot";

import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { readSaved, save } from "#web/saved.ts";
import { useTable } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

export const SAVED_NAME = "my-name";

export const useJoin = () => {
  const table = useTable();
  const [name, setName] = useState(() => readSaved(SAVED_NAME, v.string()) ?? "");
  const [isSending, setIsSending] = useState(false);
  const [awayName, setAwayName] = useState<string | null>(null);

  const join = async (isReturning: boolean) => {
    setIsSending(true);
    const refusal = await table.act({ type: "join", name, isReturning });
    setIsSending(false);
    if (refusal === "nameAway") setAwayName(name.trim());
    else if (refusal === null || refusal === "alreadySeated") save(SAVED_NAME, name.trim());
    else say(REFUSAL_TEXT[refusal]);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void join(false);
  };
  const sayItIsMe = () => void join(true);
  const sayItIsNotMe = () => {
    setAwayName(null);
    setName("");
  };
  return { name, setName, submit, isSending, awayName, sayItIsMe, sayItIsNotMe };
};
