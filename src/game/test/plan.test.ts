import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, minutesOf, mixEvening, planMinutes, swapFor, type Mood } from "#game/index.ts";
import { seededRandom, setTable } from "#game/test/table.ts";

const wish = (minutes: number, mood: Mood = "mixed", people = 6, seed = 5) => ({
  minutes,
  mood,
  people,
  settings: DEFAULT_SETTINGS,
  removed: [],
  random: seededRandom(seed),
});

const EVENINGS = [15, 20, 30, 45, 60, 90, 120].flatMap(minutes =>
  (["calm", "lively", "mixed"] as const).flatMap(mood => [2, 3, 6, 12].map(people => ({ minutes, mood, people })))
);

describe("«خلطة اللمّة»", () => {
  it.each(EVENINGS)("mixes $minutes minutes, $mood, for $people", ({ minutes, mood, people }) => {
    const wanted = wish(minutes, mood, people);
    const evening = mixEvening(wanted);
    const total = planMinutes(evening, wanted);
    expect(evening.length).toBeGreaterThan(1);
    expect(evening.at(-1)).toBe("closing");
    expect(new Set(evening).size).toBe(evening.length);
    expect(total).toBeLessThanOrEqual(minutes);
    if (minutes <= 60) expect(total).toBeGreaterThan(minutes * 0.6);
  });

  it("gives out the titles right before the crowning, once an evening is long enough for them", () => {
    for (const minutes of [45, 60, 90]) expect(mixEvening(wish(minutes)).slice(-2)).toEqual(["titles", "closing"]);
    expect(mixEvening(wish(15))).not.toContain("titles");
    expect(mixEvening({ ...wish(60), removed: ["titles"] })).not.toContain("titles");
  });

  it("leaves out what the owner removed, and what a small table cannot play", () => {
    const evenings = Array.from({ length: 40 }, (_, seed) =>
      mixEvening({ ...wish(120, "lively", 2, seed + 1), removed: ["whack"] })
    ).flat();
    for (const segment of ["whack", "outsider", "taboo", "bluff"]) expect(evenings).not.toContain(segment);
    expect(evenings).toContain("bomb");
  });

  it("is not the same evening every time", () => {
    const evenings = [1, 2, 3, 4, 5, 6].map(seed => mixEvening(wish(60, "mixed", 6, seed)).join(" "));
    expect(new Set(evenings).size).toBeGreaterThan(3);
  });

  it("swaps one for another that is not in the evening yet", () => {
    const wanted = wish(60);
    const evening = mixEvening(wanted);
    const other = swapFor(evening[1] ?? "quiz", evening, wanted);
    expect(other).not.toBeNull();
    expect(evening).not.toContain(other);
  });

  it("knows that more people take longer where everyone has a turn", () => {
    const few = { people: 3, settings: DEFAULT_SETTINGS };
    const many = { people: 12, settings: DEFAULT_SETTINGS };
    expect(minutesOf("talk", many)).toBeGreaterThan(minutesOf("talk", few));
    expect(minutesOf("quiz", many)).toBe(minutesOf("quiz", few));
  });

  it("goes on by itself as the host opens the segments, in whatever order", () => {
    const table = setTable();
    table.join("أ", "ب");
    expect(table.act("أ", { type: "plan", rest: ["quiz"] })).toBe("notHost");
    table.host({ type: "plan", rest: ["quiz", "globe", "closing"] });
    table.host({ type: "segment", segment: "globe" });
    expect(table.view("أ").plan).toEqual({ done: ["globe"], rest: ["quiz", "closing"] });
    table.host({ type: "segment", segment: "word" });
    expect(table.view("أ").plan.rest).toEqual(["quiz", "closing"]);
    table.host({ type: "plan", rest: [] });
    expect(table.view("أ").plan).toEqual({ done: [], rest: [] });
  });
});
