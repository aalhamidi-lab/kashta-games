import { useState, type SyntheticEvent } from "react";

import { tidyCode } from "#protocol/codes.ts";
import { codeProblem } from "#web/copy/codes.ts";
import { recentGames } from "#web/home/recent-games.ts";
import { goTo } from "#web/route.ts";
import { say } from "#web/ui/notices.ts";

// what: the box for a code. The game opens on the page at this path.
export const useCodeForm = (path: "/" | "/tv") => {
  const [code, setCode] = useState("");
  const [games] = useState(recentGames);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    const problem = codeProblem(code);
    if (problem === null) goTo(`${path}?g=${tidyCode(code)}`);
    else say(problem);
  };
  return { code, setCode, submit, games };
};
