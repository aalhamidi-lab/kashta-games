import type { Segment } from "#game/index.ts";
import { NewsSheet } from "#web/news/news-sheet.tsx";
import { useNews } from "#web/news/use-news.ts";
import { cx } from "#web/ui/cx.ts";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/ui/link-strip.module.css";

// what: tells whoever played before what has come since, until they have opened it.
export const NewsStrip = ({ removed }: { removed: readonly Segment[] }) => {
  const { isOffered, names, isOpen, open, close } = useNews(removed);
  if (!isOffered || names === "") return null;
  return (
    <>
      <button type="button" className={cx(styles.strip, styles.news)} onClick={open}>
        <Icon name="new" />
        <strong>وش الجديد؟</strong>
        <span>{names}</span>
      </button>
      {isOpen && <NewsSheet removed={removed} onClose={close} />}
    </>
  );
};
