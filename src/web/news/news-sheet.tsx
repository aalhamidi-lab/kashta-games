import type { Release } from "#web/copy/releases.ts";
import { ReleaseList } from "#web/news/release-list.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/news/news-sheet.module.css";

interface NewsSheetProps {
  releases: readonly Release[];
  onClose: () => void;
}

// what: what came since the last visit. The older releases are on a page of their own.
export const NewsSheet = ({ releases, onClose }: NewsSheetProps) => (
  <Sheet title="وش الجديد؟" onClose={onClose}>
    <ReleaseList releases={releases} />
    <a href="/news" className={styles.all}>
      كل الإصدارات
    </a>
  </Sheet>
);
