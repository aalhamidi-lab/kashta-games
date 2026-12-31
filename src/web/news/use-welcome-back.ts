import { useState } from "react";

import type { Segment } from "#game/index.ts";
import { markNewsSeen, missedReleases, seenNews } from "#web/news/seen-news.ts";

export const useWelcomeBack = (removed: readonly Segment[]) => {
  const [seen] = useState(seenNews.get);
  const [isClosed, setIsClosed] = useState(false);
  const missed = missedReleases(seen, removed);
  // why: a game that starts takes the sheet away unread, so only the one who closes it has seen it.
  const close = () => {
    markNewsSeen();
    setIsClosed(true);
  };
  return { missed, isOpen: !isClosed && missed.length > 0, close };
};
