import { useState } from "react";

import type { AllReviews } from "#protocol/review.ts";
import { arabicNumber, counted, REVIEWS } from "#web/copy/arabic.ts";
import { releaseName } from "#web/copy/releases.ts";
import { Bars } from "#web/owner/bars.tsx";
import { removeReviews } from "#web/owner/owner-api.ts";
import { SummaryPart } from "#web/owner/summary-part.tsx";
import type { Change } from "#web/owner/use-owner.ts";
import { Chips } from "#web/ui/chips.tsx";
import { ConfirmButton } from "#web/ui/confirm-button.tsx";

import styles from "#web/owner/reviews-panel.module.css";

interface ReviewsPanelProps {
  reviews: AllReviews;
  change: Change;
}

const ALL = "all";
const nameOf = (release: string | null) => (release === null ? "قبل ٢٫٠٤" : releaseName(release));

export const ReviewsPanel = ({ reviews: { all, releases }, change }: ReviewsPanelProps) => {
  const [chosen, setChosen] = useState<string | null>(null);
  const [newest] = releases;
  if (newest === undefined) {
    return (
      <section className={styles.panel}>
        <h2>ما وصل تقييم للحين</h2>
        <p>إذا اختار مدير اللمّة «التتويج» من الفقرات، يقيّم الكل «ملح اللمّة» من ١٠، وتطلع لك النتائج هنا بدون أسماء.</p>
      </section>
    );
  }
  const choices = [
    ...releases.map(({ release, summary }) => ({ name: nameOf(release), summary })),
    { name: ALL, summary: all },
  ];
  // why: the last review of a release may have just been removed, and then the page goes back to the newest.
  const shown = choices.find(({ name }) => name === chosen) ?? {
    name: nameOf(newest.release),
    summary: newest.summary,
  };
  return (
    <div className={styles.reviews}>
      <section className={styles.panel}>
        <Chips
          label="تقييم أي إصدار؟"
          chips={choices.map(({ name }) => ({
            key: name,
            label: name === ALL ? "كل الإصدارات" : name,
            isOn: name === shown.name,
            onPress: () => setChosen(name),
          }))}
        />
      </section>
      {shown.name === ALL && releases.length > 1 && (
        <section className={styles.panel}>
          <h2>متوسط كل إصدار من ١٠</h2>
          <Bars
            bars={releases.map(({ release, summary: { average, count } }) => ({
              key: nameOf(release),
              label: nameOf(release),
              note: `(${counted(count, REVIEWS)})`,
              share: (average ?? 0) * 10,
              value: arabicNumber(average ?? 0),
            }))}
          />
        </section>
      )}
      <SummaryPart key={shown.name} summary={shown.summary} change={change} />
      <ConfirmButton
        question="أكيد؟ من كل الإصدارات، وما ترجع"
        onConfirm={() => void change(async () => removeReviews(null), "مسحنا كل التقييمات")}
      >
        امسح كل التقييمات
      </ConfirmButton>
    </div>
  );
};
