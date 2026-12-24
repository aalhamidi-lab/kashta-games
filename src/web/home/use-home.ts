import { useEffect, useState } from "react";

import { DEFAULT_SETTINGS, REMOVED_AT_FIRST } from "#game/index.ts";
import type { Home } from "#protocol/messages.ts";
import { visit } from "#web/api.ts";

const { title, tagline } = DEFAULT_SETTINGS;
const FIRST: Home = { online: 0, title, tagline, removed: [...REMOVED_AT_FIRST] };

export const useHome = () => {
  const [home, setHome] = useState(FIRST);
  useEffect(() => {
    const visiting = { isOver: false };
    const load = async () => {
      const answer = await visit(false).catch(() => null);
      if (answer !== null && !visiting.isOver) setHome(answer);
    };
    void load();
    return () => {
      visiting.isOver = true;
    };
  }, []);
  return home;
};
