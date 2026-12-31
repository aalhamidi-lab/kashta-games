import type { Segment } from "#game/index.ts";
import { NewsSheet } from "#web/news/news-sheet.tsx";
import { useNews } from "#web/news/use-news.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/ui/link-strip.module.css";

// why: a host has people to bring in first, so what is new waits here until they ask for it.
export const NewsStrip = ({ removed }: { removed: readonly Segment[] }) => {
  const { missed, names, isOpen, open, close } = useNews(removed);
  if (missed.length === 0) return null;
  return (
    <>
      <button type="button" className={cx(styles.strip, styles.news)} onClick={open}>
        <Icon name="new" />
        <strong>وش الجديد؟</strong>
        <span>{names}</span>
      </button>
      {isOpen && <NewsSheet releases={missed} onClose={close} />}
    </>
  );
};
