import type { Segment } from "#game/index.ts";
import { releasesWithout, titleOf } from "#web/copy/releases.ts";
import { Art } from "#web/ui/art.tsx";
import { Icon } from "#web/ui/icon.tsx";
import { Sheet } from "#web/ui/sheet.tsx";

import styles from "#web/news/news-sheet.module.css";

interface NewsSheetProps {
  removed: readonly Segment[];
  onClose: () => void;
}

export const NewsSheet = ({ removed, onClose }: NewsSheetProps) => (
  <Sheet title="وش الجديد؟" onClose={onClose}>
    {releasesWithout(removed).map(({ no, news }) => (
      <section key={no} className={styles.release}>
        <h3 className={styles.no}>{`الإصدار ${no}`}</h3>
        <ul className={styles.news}>
          {news.map(item => (
            <li key={titleOf(item)} className={styles.item}>
              {"segment" in item ? (
                <span className={styles.sign} data-segment={item.segment}>
                  <Art name={`segment-${item.segment}`} />
                </span>
              ) : (
                <span className={styles.sign}>
                  <Icon name={item.icon} />
                </span>
              )}
              <p>
                <strong>{titleOf(item)}</strong>
                <span>{item.text}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </Sheet>
);
