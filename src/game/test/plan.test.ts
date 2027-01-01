import { describe, expect, it } from "vitest";

import {
  CONTESTS,
  DEFAULT_SETTINGS,
  GAMES,
  minutesOf,
  mixEvening,
  planMinutes,
  SHARES,
  swapFor,
  type Mood,
} from "#game/index.ts";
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
  (["calm", "lively", "games", "mixed"] as const).flatMap(mood =>
    [2, 3, 6, 12].map(people => ({ minutes, mood, people }))
  )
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

  const SEEDS = Array.from({ length: 60 }, (_, seed) => seed + 1);
  const middleOf = (wanted: ReturnType<typeof wish>) =>
    mixEvening(wanted).filter(segment => [...CONTESTS, ...GAMES, ...SHARES].includes(segment));

  it("gives an hour some contests, some games and some talk, whoever is there", () => {
    for (const seed of SEEDS) {
      const evening = middleOf(wish(60, "mixed", 5, seed));
      for (const kind of [CONTESTS, GAMES, SHARES]) expect(evening.some(one => kind.includes(one))).toBe(true);
    }
  });

  it("brings games to every mood, and nothing before them to those that asked for games", () => {
    for (const mood of ["lively", "calm"] as const) {
      expect(SEEDS.some(seed => middleOf(wish(60, mood, 5, seed)).some(one => GAMES.includes(one)))).toBe(true);
    }
    for (const seed of SEEDS) {
      const evening = middleOf(wish(30, "games", 5, seed));
      const firstOther = evening.findIndex(one => !GAMES.includes(one));
      const games = firstOther === -1 ? evening : evening.slice(0, firstOther);
      expect(games.length).toBeGreaterThan(1);
      expect(evening.filter(one => GAMES.includes(one))).toEqual(games);
    }
  });

  it("swaps a game for a game while there is one, for those that asked for games", () => {
    const wanted = wish(30, "games", 5);
    const other = swapFor("whack", mixEvening(wanted), wanted);
    expect(GAMES).toContain(other);
  });

  it("finds two segments for a quarter of an hour, whatever the mood and however many they are", () => {
    for (const mood of ["calm", "lively", "games", "mixed"] as const) {
      for (const people of [2, 5, 8, 12]) {
        for (const seed of SEEDS) expect(mixEvening(wish(15, mood, people, seed)).length).toBeGreaterThan(2);
      }
    }
  });

  it("never swaps in a beginning or an ending for what is played in between", () => {
    for (const mood of ["calm", "lively", "games", "mixed"] as const) {
      const others = SEEDS.map(seed => swapFor("recall", ["recall"], wish(60, mood, 2, seed)));
      for (const edge of ["hello", "same", "mates", "kind", "titles"]) expect(others).not.toContain(edge);
    }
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
