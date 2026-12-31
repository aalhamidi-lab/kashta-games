import { useState, type SyntheticEvent } from "react";

import type { PersonView } from "#game/index.ts";
import { REFUSAL_TEXT } from "#web/copy/messages.ts";
import { SAVED_NAME } from "#web/room/use-join.ts";
import { save } from "#web/saved.ts";
import { useTable, useView } from "#web/table/use-table.ts";
import { say } from "#web/ui/notices.ts";

export const useRename = ({ id, name: before }: PersonView, onDone: () => void) => {
  const table = useTable();
  const { me } = useView();
  const [name, setName] = useState(before);
  const isMine = id === me;

  const change = async () => {
    const refusal = await table.act(isMine ? { type: "name", name } : { type: "rename", person: id, name });
    if (refusal !== null) {
      say(refusal === "nameTaken" ? `الاسم «${name.trim()}» موجود، اكتب اسم ثاني` : REFUSAL_TEXT[refusal]);
      return;
    }
    // why: the next game on this phone offers the name as it is written now.
    if (isMine) save(SAVED_NAME, name.trim());
    onDone();
  };
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (name.trim() === before) onDone();
    else void change();
  };
  return { name, setName, submit };
};
