import { titleOf, type Release } from "#web/copy/releases.ts";
import { Art } from "#web/ui/art.tsx";
import { Icon } from "#web/ui/icon.tsx";

import styles from "#web/news/release-list.module.css";

export const ReleaseList = ({ releases }: { releases: readonly Release[] }) =>
  releases.map(({ no, news }) => (
    <section key={no} className={styles.release} aria-labelledby={`release-${no}`}>
      <h3 id={`release-${no}`} className={styles.no}>{`الإصدار ${no}`}</h3>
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
  ));
