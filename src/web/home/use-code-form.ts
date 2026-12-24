import { useState, type SyntheticEvent } from "react";

import { isCode } from "#protocol/messages.ts";
import { recentGames } from "#web/home/recent-games.ts";
import { goTo } from "#web/route.ts";
import { say } from "#web/ui/notices.ts";

// what: the box for a code. The game opens on the page at this path.
export const useCodeForm = (path: "/" | "/tv") => {
  const [code, setCode] = useState("");
  const [games] = useState(recentGames);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const tidy = code.trim().toUpperCase();
    if (isCode(tidy)) goTo(`${path}?g=${tidy}`);
    else say("رمز اللعبة ٥ حروف وأرقام");
  };
  return { code, setCode, submit, games };
};
