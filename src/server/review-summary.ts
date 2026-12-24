import { MAX_RATING, PLAYABLE, type Segment } from "#game/index.ts";
import { TROUBLES, type Review, type ReviewSummary, type Trouble } from "#protocol/review.ts";

const REMARKS_SHOWN = 60;

export interface KeptReview extends Review {
  day: string;
}

const withOneDecimal = (value: number) => Math.round(value * 10) / 10;

const averageOf = (scores: number[]) =>
  scores.length === 0 ? null : withOneDecimal(scores.reduce((sum, score) => sum + score, 0) / scores.length);

const bySegment = (reviews: KeptReview[]) =>
  PLAYABLE.map((segment: Segment) => ({
    segment,
    played: reviews.filter(({ played }) => played.includes(segment)).length,
    chosen: reviews.filter(({ best }) => best === segment).length,
  }))
    .filter(({ played }) => played > 0)
    // why: a segment that few have played may still be the one they liked best, so it is the share that counts.
    .toSorted((a, b) => b.chosen / b.played - a.chosen / a.played || b.played - a.played);

const byTrouble = (hosts: KeptReview[]) =>
  TROUBLES.map((trouble: Trouble) => ({ trouble, count: hosts.filter(host => host.trouble === trouble).length }))
    .filter(({ count }) => count > 0)
    .toSorted((a, b) => b.count - a.count);

// what: the reviews come with the latest first, and the remarks stay in that order.
export const summarize = (reviews: KeptReview[]): ReviewSummary => {
  const hosts = reviews.filter(({ trouble }) => trouble !== null);
  return {
    count: reviews.length,
    evenings: new Set(reviews.map(({ evening }) => evening)).size,
    average: averageOf(reviews.map(({ score }) => score)),
    scores: Array.from({ length: MAX_RATING }, (_, place) => reviews.filter(({ score }) => score === place + 1).length),
    segments: bySegment(reviews),
    hosts: hosts.length,
    troubles: byTrouble(hosts),
    remarks: reviews
      .filter(({ remark }) => remark !== "")
      .slice(0, REMARKS_SHOWN)
      .map(({ id, day, score, isHost, remark }) => ({ id, day, score, isHost, text: remark })),
  };
};
