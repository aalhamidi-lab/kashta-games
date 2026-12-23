import { useState } from "react";

import { openRoom, RequestError } from "#web/api.ts";
import { requestText } from "#web/copy/messages.ts";
import { goTo } from "#web/route.ts";
import { say } from "#web/ui/notices.ts";

export const useStart = () => {
  const [isStarting, setIsStarting] = useState(false);
  const start = async () => {
    setIsStarting(true);
    try {
      const { code } = await openRoom();
      goTo(`/?g=${code}`);
    } catch (error) {
      say(requestText(error instanceof RequestError ? error.reason : "unknown"));
      setIsStarting(false);
    }
  };
  return { start, isStarting };
};
