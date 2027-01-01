import { useState, type SyntheticEvent } from "react";

import { isKey, tidyCode } from "#protocol/codes.ts";
import { KEY_RULE } from "#web/copy/codes.ts";
import type { Problem } from "#web/table/table.ts";
import { say } from "#web/ui/notices.ts";

export const asksForKey = (link: Problem) => link === "locked" || link === "wrongKey" || link === "lastKey";

export const useLockedDoor = (enter: (key: string) => void) => {
  const [text, setText] = useState("");
  const type = (typed: string) => setText(tidyCode(typed));
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (isKey(text)) enter(text);
    else say(KEY_RULE);
  };
  return { text, type, submit };
};
