import { useState } from "react";

import type { Segment } from "#game/index.ts";
import { headline, isFresh, markNewsSeen, seenNews } from "#web/news/seen-news.ts";

export const useNews = (removed: readonly Segment[]) => {
  // why: the strip stays where it is after it was opened, so that nothing moves under the finger.
  const [seen] = useState(seenNews.get);
  const [isOpen, setIsOpen] = useState(false);
  const open = () => {
    markNewsSeen();
    setIsOpen(true);
  };
  return { isOffered: isFresh(seen), names: headline(seen, removed), isOpen, open, close: () => setIsOpen(false) };
};
