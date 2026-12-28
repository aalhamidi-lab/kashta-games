import type { Segment } from "#game/index.ts";
import type { ReviewSummary } from "#protocol/review.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { TopThree } from "#web/owner/top-three.tsx";
import { isSacred } from "#web/stage/closing/review-steps.ts";

import styles from "#web/owner/stats-panel.module.css";

type OpinionsProps = Pick<ReviewSummary, "segments" | "mostLiked" | "leastLiked">;

// what: which segments people liked most and least, and then what they said about each one.
export const Opinions = ({ segments, mostLiked, leastLiked }: OpinionsProps) => {
  const entriesFor = (named: Segment[], answer: "best" | "least") =>
    named.flatMap(name =>
      segments
        .filter(({ segment }) => segment === name)
        .map(opinion => ({
          segment: name,
          value: `اختارها ${arabicNumber(opinion[answer])} من ${arabicNumber(opinion.played)}`,
        }))
    );
  return (
    <>
      <TopThree
        title="أكثر ٣ فقرات عجبت الناس"
        empty="ما أحد اختار أحلى فقرة للحين"
        entries={entriesFor(mostLiked, "best")}
      />
      <TopThree
        title="أقل ٣ فقرات عجبت الناس"
        empty="ما أحد اختار أقل فقرة للحين"
        entries={entriesFor(leastLiked, "least")}
      />
      {segments.length > 0 && (
        <table className={styles.table}>
          <caption>رأي الناس في كل فقرة</caption>
          <thead>
            <tr>
              <th scope="col">الفقرة</th>
              <th scope="col">قيّموها</th>
              <th scope="col">أحلى</th>
              <th scope="col">أقل</th>
            </tr>
          </thead>
          <tbody>
            {segments.map(({ segment, played, best, least }) => (
              <tr key={segment}>
                <th scope="row">{SEGMENT_NAME[segment]}</th>
                <td>{scoreText(played)}</td>
                <td>{scoreText(best)}</td>
                <td>{isSacred(segment) ? "—" : scoreText(least)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
};
