import type { Segment } from "#game/index.ts";
import { putOffRelease, takeRelease } from "#web/news/newer-release.ts";
import { useNewerRelease } from "#web/news/use-newer-release.ts";
import { Button } from "#web/ui/button.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/news/update-notice.module.css";

// what: tells whoever opened the page before a release that there is a new one, and never in the middle of a game.
export const UpdateNotice = ({ removed }: { removed: readonly Segment[] }) => {
  const release = useNewerRelease();
  if (release === null) return null;
  const gone = new Set<string | undefined>(removed);
  return (
    <Sheet title="نزل إصدار جديد!" onClose={() => putOffRelease(release)}>
      <div className={styles.ways}>
        <Button tone="chili" onClick={() => takeRelease(release)}>
          حدّث الحين
        </Button>
        <Button tone="mist" onClick={() => putOffRelease(release)}>
          بعدين
        </Button>
      </div>
      <h3 className={styles.no}>{`وش الجديد في الإصدار ${release.no}؟`}</h3>
      <ul className={styles.news}>
        {release.news
          .filter(({ segment }) => segment === undefined || !gone.has(segment))
          .map(({ title, text }) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
      </ul>
    </Sheet>
  );
};
