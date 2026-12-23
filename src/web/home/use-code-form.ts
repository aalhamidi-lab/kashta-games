import { useState, type SyntheticEvent } from "react";

import { isCode } from "#protocol/messages.ts";
import { recentGames } from "#web/home/recent-games.ts";
import { goTo } from "#web/route.ts";
import { say } from "#web/ui/notices.ts";

export const useCodeForm = () => {
  const [code, setCode] = useState("");
  const [games] = useState(recentGames);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const tidy = code.trim().toUpperCase();
    if (isCode(tidy)) goTo(`/?g=${tidy}`);
    else say("رمز اللعبة ٥ حروف وأرقام");
  };
  return { code, setCode, submit, games };
};
