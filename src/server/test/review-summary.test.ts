import { describe, expect, it } from "vitest";

import { summarize, summarizeAll, type KeptReview } from "#server/review-summary.ts";

const review = (id: string, change: Partial<KeptReview> = {}): KeptReview => ({
  id,
  evening: "evening1",
  release: "٢٫٠٤",
  day: "2026-12-24",
  score: 8,
  best: null,
  least: null,
  played: ["quiz"],
  isHost: false,
  trouble: null,
  remark: "",
  ...change,
});

describe("what the owner reads about the game", () => {
  it("has no average before anyone has rated", () => {
    expect(summarize([])).toMatchObject({
      count: 0,
      evenings: 0,
      average: null,
      segments: [],
      mostLiked: [],
      leastLiked: [],
      troubles: [],
    });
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
      { segment: "balloons", played: 1, best: 1, least: 0 },
      { segment: "quiz", played: 5, best: 2, least: 0 },
    ]);
  });

  it("names three at most as the best liked and as the least, and only those that somebody chose", () => {
    const played = ["quiz", "fast", "verse", "word", "line"] as const;
    const said = (id: string, best: (typeof played)[number], least: (typeof played)[number] | null) =>
      review(id, { played: [...played], best, least });
    const { mostLiked, leastLiked } = summarize([
      said("a", "quiz", "line"),
      said("b", "quiz", "line"),
      said("c", "quiz", null),
      said("d", "fast", "word"),
      said("e", "fast", null),
      said("f", "verse", null),
      said("g", "word", null),
    ]);
    expect(mostLiked).toEqual(["quiz", "fast", "verse"]);
    expect(leastLiked).toEqual(["line", "word"]);
  });

  it("trusts many who agree more than the only one who played something", () => {
    const crowd = Array.from({ length: 10 }, (_, no) => review(`c${no}`, { best: no < 7 ? "quiz" : null }));
    expect(summarize([review("one", { played: ["globe"], best: "globe" }), ...crowd]).mostLiked).toEqual([
      "quiz",
      "globe",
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

  it("tells the releases apart, the newest first and those that name none at the end", () => {
    const { all, releases } = summarizeAll([
      review("a", { release: null, score: 4 }),
      review("b", { release: "٢٫٠٩", score: 6 }),
      review("c", { release: "٢٫١٠", score: 10 }),
      review("d", { release: "٢٫٠٩", score: 8 }),
    ]);
    expect(all).toMatchObject({ count: 4, average: 7 });
    expect(releases.map(({ release, summary: { count, average } }) => [release, count, average])).toEqual([
      ["٢٫١٠", 1, 10],
      ["٢٫٠٩", 2, 7],
      [null, 1, 4],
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
