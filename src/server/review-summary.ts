import { MAX_RATING, PLAYABLE, type Segment } from "#game/index.ts";
import { TROUBLES, type AllReviews, type Review, type ReviewSummary, type Trouble } from "#protocol/review.ts";

const REMARKS_SHOWN = 60;
const NAMED = 3;
// why: anybody can send a number that never was, and it must not make the owner's page grow without end.
const RELEASES_SHOWN = 20;

export interface KeptReview extends Review {
  day: string;
}

const withOneDecimal = (value: number) => Math.round(value * 10) / 10;

const averageOf = (scores: number[]) =>
  scores.length === 0 ? null : withOneDecimal(scores.reduce((sum, score) => sum + score, 0) / scores.length);

type Answer = "best" | "least";
type Opinion = ReviewSummary["segments"][number];

// why: one player who liked the only thing they played says less than twenty out of thirty.
const DOUBT = 2;
const weightOf = ({ played, ...named }: Opinion, answer: Answer) => named[answer] / (played + DOUBT);

const mostNamed = (segments: Opinion[], answer: Answer) =>
  segments
    .filter(opinion => opinion[answer] > 0)
    .toSorted((a, b) => weightOf(b, answer) - weightOf(a, answer) || b[answer] - a[answer])
    .slice(0, NAMED)
    .map(({ segment }) => segment);

const bySegment = (reviews: KeptReview[]): Opinion[] =>
  PLAYABLE.map((segment: Segment) => ({
    segment,
    played: reviews.filter(({ played }) => played.includes(segment)).length,
    best: reviews.filter(({ best }) => best === segment).length,
    least: reviews.filter(({ least }) => least === segment).length,
  }))
    .filter(({ played }) => played > 0)
    .toSorted((a, b) => weightOf(b, "best") - weightOf(a, "best") || a.least - b.least);

const byTrouble = (hosts: KeptReview[]) =>
  TROUBLES.map((trouble: Trouble) => ({ trouble, count: hosts.filter(host => host.trouble === trouble).length }))
    .filter(({ count }) => count > 0)
    .toSorted((a, b) => b.count - a.count);

// what: the reviews come with the latest first, and the remarks stay in that order.
export const summarize = (reviews: KeptReview[]): ReviewSummary => {
  const segments = bySegment(reviews);
  const hosts = reviews.filter(({ trouble }) => trouble !== null);
  return {
    count: reviews.length,
    evenings: new Set(reviews.map(({ evening }) => evening)).size,
    average: averageOf(reviews.map(({ score }) => score)),
    scores: Array.from({ length: MAX_RATING }, (_, place) => reviews.filter(({ score }) => score === place + 1).length),
    segments,
    mostLiked: mostNamed(segments, "best"),
    leastLiked: mostNamed(segments, "least"),
    hosts: hosts.length,
    troubles: byTrouble(hosts),
    remarks: reviews
      .filter(({ remark }) => remark !== "")
      .slice(0, REMARKS_SHOWN)
      .map(({ id, day, score, isHost, remark }) => ({ id, day, score, isHost, text: remark })),
  };
};

const newestFirst = (a: string | null, b: string | null) => {
  if (a === null || b === null) return Number(a === null) - Number(b === null);
  return b.localeCompare(a, "ar", { numeric: true });
};

// what: the reviews of each release by themselves, the newest release first and those that name none at the end.
export const summarizeAll = (reviews: KeptReview[]): AllReviews => ({
  all: summarize(reviews),
  releases: [...new Set(reviews.map(({ release }) => release))]
    .slice(0, RELEASES_SHOWN)
    .toSorted(newestFirst)
    .map(release => ({ release, summary: summarize(reviews.filter(review => review.release === release)) })),
});
