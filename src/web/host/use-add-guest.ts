import { useState, type SyntheticEvent } from "react";

import type { Refusal } from "#game/index.ts";
import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { useTable } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

// why: the host types names for others, and the next one may be in the box by the time the last one is refused.
const hostText = (refusal: Refusal, name: string) => {
  if (refusal === "tableFull") return "اكتمل العدد. زوّده من الإعدادات";
  return refusal === "nameTaken" ? `الاسم «${name.trim()}» موجود، اكتب اسم ثاني` : REFUSAL_TEXT[refusal];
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
    say(hostText(refusal, name));
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (name.trim() !== "") void add();
  };
  return { name, setName, submit };
};
