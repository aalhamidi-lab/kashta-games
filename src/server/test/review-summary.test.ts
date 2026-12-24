import { describe, expect, it } from "vitest";

import { summarize, type KeptReview } from "#server/review-summary.ts";

const review = (id: string, change: Partial<KeptReview> = {}): KeptReview => ({
  id,
  evening: "evening1",
  day: "2026-12-24",
  score: 8,
  best: null,
  played: ["quiz"],
  isHost: false,
  trouble: null,
  remark: "",
  ...change,
});

describe("what the owner reads about the game", () => {
  it("has no average before anyone has rated", () => {
    expect(summarize([])).toMatchObject({ count: 0, evenings: 0, average: null, segments: [], troubles: [] });
  });

  it("adds up the marks of every evening", () => {
    const { count, evenings, average, scores } = summarize([
      review("a", { score: 10 }),
      review("b", { score: 10 }),
      review("c", { score: 6, evening: "evening2" }),
    ]);
    expect({ count, evenings, average }).toEqual({ count: 3, evenings: 2, average: 8.7 });
    expect(scores).toEqual([0, 0, 0, 0, 0, 1, 0, 0, 0, 2]);
  });

  it("ranks a segment by its share of those who played it, and not by how many played", () => {
    const { segments } = summarize([
      review("a", { played: ["quiz", "balloons"], best: "balloons" }),
      review("b", { best: "quiz" }),
      review("c"),
      review("d", { best: "quiz" }),
      review("e"),
    ]);
    expect(segments).toEqual([
      { segment: "balloons", played: 1, chosen: 1 },
      { segment: "quiz", played: 5, chosen: 2 },
    ]);
  });

  it("counts what tires the hosts who answered, and leaves out who passed the question", () => {
    const { hosts, troubles } = summarize([
      review("a", { isHost: true, trouble: "points" }),
      review("b", { isHost: true, trouble: "none" }),
      review("c", { isHost: true, trouble: "points" }),
      review("d", { isHost: true }),
      review("e"),
    ]);
    expect(hosts).toBe(3);
    expect(troubles).toEqual([
      { trouble: "points", count: 2 },
      { trouble: "none", count: 1 },
    ]);
  });

  it("shows the remarks without saying whose they are, the latest first", () => {
    const { remarks } = summarize([
      review("b", { remark: "أحلى لعبة" }),
      review("a"),
      review("c", { remark: "زيدوا أسئلة" }),
    ]);
    expect(remarks.map(({ text }) => text)).toEqual(["أحلى لعبة", "زيدوا أسئلة"]);
    expect(Object.keys(remarks[0] ?? {}).toSorted()).toEqual(["day", "id", "isHost", "score", "text"]);
  });
});
