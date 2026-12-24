import { useState, type SyntheticEvent } from "react";

import type { Refusal } from "#game/index.ts";
import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { useTable } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

// why: the usual words speak to a player with a phone in hand, and here the host types a name for somebody else.
const HOST_TEXT: Partial<Record<Refusal, string>> = {
  tableFull: "اكتمل العدد. زوّده من الإعدادات",
  nameTaken: "الاسم موجود، اكتب اسم ثاني",
};

export const useAddGuest = () => {
  const table = useTable();
  const [name, setName] = useState("");
  const add = async () => {
    // why: whoever seats several people writes the next name before the answer to this one is here.
    setName("");
    const refusal = await table.act({ type: "seat", name });
    if (refusal === null) return;
    setName(next => (next === "" ? name : next));
    say(HOST_TEXT[refusal] ?? REFUSAL_TEXT[refusal]);
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (name.trim() !== "") void add();
  };
  return { name, setName, submit };
};
