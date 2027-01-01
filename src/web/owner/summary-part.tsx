import type { ReviewSummary } from "#protocol/review.ts";
import { arabicNumber, counted, EVENINGS, HOSTS, REVIEWS } from "#web/copy/arabic.ts";
import { TROUBLE_TEXT } from "#web/copy/closing.ts";
import { Bars } from "#web/owner/bars.tsx";
import { Opinions } from "#web/owner/opinions.tsx";
import { removeReviews } from "#web/owner/owner-api.ts";
import { RemarkRow } from "#web/owner/remark-row.tsx";
import { ScoreColumns } from "#web/owner/score-columns.tsx";
import type { Change } from "#web/owner/use-owner.ts";

import styles from "#web/owner/reviews-panel.module.css";

interface SummaryPartProps {
  summary: ReviewSummary;
  change: Change;
}

const percent = (part: number, whole: number) => Math.round((part / whole) * 100);

// what: what people said about one release, or about all of them.
export const SummaryPart = ({ summary, change }: SummaryPartProps) => {
  const { count, evenings, average, scores, segments, mostLiked, leastLiked, hosts, troubles, remarks } = summary;
  return (
    <>
      <section className={styles.panel}>
        <p className={styles.average}>
          <strong>{arabicNumber(average ?? 0)}</strong> من ١٠
        </p>
        <p className={styles.from}>
          متوسط {counted(count, REVIEWS)} من {counted(evenings, EVENINGS)}
        </p>
        <ScoreColumns label="كم واحد عطى كل درجة" scores={scores} />
      </section>
      <Opinions segments={segments} mostLiked={mostLiked} leastLiked={leastLiked} />
      {hosts > 0 && (
        <section className={styles.panel}>
          <h2>وش يتعب مدير اللمّة</h2>
          <p className={styles.from}>جاوب {counted(hosts, HOSTS)}</p>
          <Bars
            bars={troubles.map(({ trouble, count: times }) => ({
              key: trouble,
              label: TROUBLE_TEXT[trouble],
              share: percent(times, hosts),
              value: arabicNumber(times),
            }))}
          />
        </section>
      )}
      {remarks.length > 0 && (
        <section className={styles.panel}>
          <h2>ملاحظات</h2>
          <ul>
            {remarks.map(remark => (
              <RemarkRow
                key={remark.id}
                remark={remark}
                onRemove={() => void change(async () => removeReviews(remark.id), "حذفنا التقييم")}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
};
