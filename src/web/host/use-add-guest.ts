import { useState, type SyntheticEvent } from "react";

import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { useTable } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

export const useAddGuest = () => {
  const table = useTable();
  const [name, setName] = useState("");
  const add = async () => {
    const refusal = await table.act({ type: "seat", name });
    if (refusal === null) setName("");
    else say(refusal === "tableFull" ? "اكتمل العدد. زوّده من الإعدادات" : REFUSAL_TEXT[refusal]);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (name.trim() !== "") void add();
  };
  return { name, setName, submit };
};
