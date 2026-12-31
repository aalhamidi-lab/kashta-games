import { useState } from "react";

import type { Segment } from "#game/index.ts";
import { headline, markNewsSeen, missedReleases, seenNews } from "#web/news/seen-news.ts";

export const useNews = (removed: readonly Segment[]) => {
  // why: the strip stays where it is after it was opened, so that nothing moves under the finger.
  const [seen] = useState(seenNews.get);
  const [isOpen, setIsOpen] = useState(false);
  const missed = missedReleases(seen, removed);
  const open = () => {
    markNewsSeen();
    setIsOpen(true);
  };
  return { missed, names: headline(missed), isOpen, open, close: () => setIsOpen(false) };
};
