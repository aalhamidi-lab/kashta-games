import type { Segment } from "#game/index.ts";
import { VERSION } from "#web/copy/releases.ts";
import { NewsSheet } from "#web/news/news-sheet.tsx";
import { useNews } from "#web/news/use-news.ts";

import styles from "#web/news/version-button.module.css";

// what: the number of the version, which opens what is new in it for whoever has already seen it once.
export const VersionButton = ({ removed }: { removed: readonly Segment[] }) => {
  const { isOpen, open, close } = useNews(removed);
  return (
    <>
      <button type="button" className={styles.version} onClick={open}>
        {VERSION}
        <span className={styles.more}>وش الجديد؟</span>
      </button>
      {isOpen && <NewsSheet removed={removed} onClose={close} />}
    </>
  );
};
