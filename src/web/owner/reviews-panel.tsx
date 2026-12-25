import type { ReviewSummary } from "#protocol/review.ts";
import { arabicNumber, counted, EVENINGS, HOSTS, REVIEWS, shareText } from "#web/copy/arabic.ts";
import { TROUBLE_TEXT } from "#web/copy/closing.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { Bars } from "#web/owner/bars.tsx";
import { removeReviews } from "#web/owner/owner-api.ts";
import { RemarkRow } from "#web/owner/remark-row.tsx";
import { ScoreColumns } from "#web/owner/score-columns.tsx";
import type { Change } from "#web/owner/use-owner.ts";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";

import styles from "#web/owner/reviews-panel.module.css";

interface ReviewsPanelProps {
  reviews: ReviewSummary;
  change: Change;
}

const percent = (part: number, whole: number) => Math.round((part / whole) * 100);

export const ReviewsPanel = ({ reviews, change }: ReviewsPanelProps) => {
  const { count, evenings, average, scores, segments, hosts, troubles, remarks } = reviews;
  if (average === null) {
    return (
      <section className={styles.panel}>
        <h2>ما وصل تقييم للحين</h2>
        <p>إذا اختار مدير اللعبة «التتويج» من الفقرات، يقيّم الكل اللعبة من ١٠، وتطلع لك النتائج هنا بدون أسماء.</p>
      </section>
    );
  }
  return (
    <div className={styles.reviews}>
      <section className={styles.panel}>
        <p className={styles.average}>
          <strong>{arabicNumber(average)}</strong> من ١٠
        </p>
        <p className={styles.from}>
          متوسط {counted(count, REVIEWS)} من {counted(evenings, EVENINGS)}
        </p>
        <ScoreColumns label="كم واحد عطى كل درجة" scores={scores} />
      </section>
      <section className={styles.panel}>
        <h2>أحلى فقرة</h2>
        <p className={styles.from}>كم من اللي لعبوها اختاروها أحلى فقرة</p>
        <Bars
          bars={segments.map(({ segment, played, chosen }) => ({
            key: segment,
            label: SEGMENT_NAME[segment],
            note: `لعبها ${arabicNumber(played)}`,
            share: percent(chosen, played),
            value: shareText(percent(chosen, played)),
          }))}
        />
      </section>
      {hosts > 0 && (
        <section className={styles.panel}>
          <h2>وش يتعب مدير اللعبة</h2>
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
      <ConfirmButton
        question="أكيد؟ ما ترجع"
        onConfirm={() => void change(async () => removeReviews(null), "مسحنا كل التقييمات")}
      >
        امسح كل التقييمات
      </ConfirmButton>
    </div>
  );
};
