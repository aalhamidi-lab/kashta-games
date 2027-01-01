import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { LONGEST_TITLES_MS, TITLE_MS } from "#game/rules.ts";
import { askOn, choiceOn, openRound, setTable, type Table } from "#game/test/table.ts";
import type { Deed, Titles } from "#game/titles-types.ts";
import { titlesFor } from "#game/titles.ts";
import { topicOf } from "#game/topics.ts";
import type { RoundKind } from "#game/types.ts";

const HOUR_MS = 3_600_000;

const titlesOn = ({ game: { stage } }: Table): Titles => {
  if (stage?.kind !== "titles") throw new Error("no titles on stage");
  return stage;
};

const openTitles = (table: Table) => {
  table.host({ type: "segment", segment: "titles" });
  return table.host({ type: "startRound" });
};

const idOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.id ?? "";
const deedsOf = (table: Table, name: string) => table.game.diary.of[idOf(table, name)] ?? {};

const answerAll = (table: Table, segment: RoundKind, [knower, ...others]: string[]) => {
  openRound(table, segment);
  const { id, right, wrong } = choiceOn(table);
  if (knower !== undefined) table.act(knower, { type: "answer", ask: id, option: right, at: table.now });
  for (const name of others) table.act(name, { type: "answer", ask: id, option: wrong, at: table.now });
  table.wait(60_000);
};

const players = (...all: Partial<Record<Deed, number>>[]) =>
  all.map((deeds, place) => ({ person: `p${place}`, deeds: { joined: 1, ...deeds } }));

describe("who gets which title", () => {
  it("gives everyone one title, and the best of a thing the better name for it", () => {
    const given = titlesFor(players({ right: 9 }, { right: 5 }, { dish: 4 }, {}));
    expect(given.map(({ person }) => person).sort()).toEqual(["p0", "p1", "p2", "p3"]);
    const of = Object.fromEntries(given.map(title => [title.person, title]));
    expect(of.p0).toMatchObject({ deed: "right", isBest: true, count: 9 });
    expect(of.p1).toMatchObject({ deed: "right", isBest: false, count: 5 });
    expect(of.p2).toMatchObject({ deed: "dish", isBest: true });
    expect(of.p3).toMatchObject({ deed: "joined", isBest: false });
  });

  it("names the topic they knew the most of, and not the one that comes first", () => {
    const given = titlesFor(players({ right: 11, religion: 2, world: 3 }, { right: 2, world: 1 }));
    expect(given[0]).toMatchObject({ deed: "world", isBest: true, count: 3 });
    const tied = titlesFor(players({ right: 6, wild: 3, history: 3 }, {}));
    expect(tied[0]).toMatchObject({ deed: "history", isBest: true });
  });

  it("lets a tie share a title, unless most of the table would have it", () => {
    const shared = titlesFor(players({ mates: 4 }, { mates: 4 }, {}, {}));
    expect(shared.filter(({ deed, isBest }) => deed === "mates" && isBest)).toHaveLength(2);
    const common = titlesFor(players({ mates: 4 }, { mates: 4 }, { mates: 4 }, {}));
    expect(common.filter(({ isBest }) => isBest)).toEqual([]);
  });

  it("says nothing about what was done once by chance", () => {
    expect(titlesFor(players({ right: 1 }, {})).map(({ deed }) => deed)).toEqual(["joined", "joined"]);
  });

  it("is not stingy with whoever knew one thing of a topic, though never in the religion", () => {
    const given = titlesFor(players({ right: 1, history: 1 }, { right: 1, religion: 1 }, {}));
    expect(given.map(({ deed }) => deed)).toEqual(["history", "joined", "joined"]);
    expect(given[0]?.isBest).toBe(false);
  });

  it("tells those who only joined in apart", () => {
    const given = titlesFor(players({}, {}, {}));
    expect(given.map(({ nth }) => nth)).toEqual([0, 1, 2]);
  });

  it("has a kind word for whoever only watched", () => {
    const given = titlesFor([...players({ right: 4 }, {}), { person: "guest", deeds: {} }]);
    expect(given.find(({ person }) => person === "guest")?.deed).toBeNull();
  });
});

describe("what the game remembers for the titles", () => {
  it("counts a right answer, and the first of them, once", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    answerAll(table, "quiz", ["أ", "ب", "ج"]);
    expect(deedsOf(table, "أ")).toMatchObject({ right: 1, first: 1, joined: 1 });
    expect(deedsOf(table, "ب").right).toBeUndefined();
  });

  it("keeps a verse for its own title, and neither for speed nor for the rest", () => {
    const table = setTable();
    table.join("أ", "ب");
    answerAll(table, "verse", ["أ", "ب"]);
    expect(deedsOf(table, "أ")).toEqual({ joined: 1, quran: 1 });
  });

  it("keeps whoever knew the prophet", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "prophet");
    const ask = askOn(table);
    if (ask.kind !== "clue") throw new Error("no clue on stage");
    table.act("أ", { type: "answer", ask: ask.id, option: ask.right ?? 0, at: table.now });
    table.wait(120_000);
    expect(deedsOf(table, "أ")).toEqual({ joined: 1, prophets: 1 });
    expect(deedsOf(table, "ب")).toEqual({});
  });

  it("knows a topic for every category that the site comes with", () => {
    const categories = [...new Set(bundledBank.questions.map(({ category }) => category))];
    expect(categories.filter(category => topicOf(category) === undefined)).toEqual([]);
  });

  it("counts the names that the host presses around one phone, and takes one back with its points", () => {
    const table = setTable();
    table.seat("أ", "ب", "ج");
    openRound(table, "quiz");
    const { id } = askOn(table);
    table.host({ type: "reveal", ask: id });
    table.host({ type: "award", person: idOf(table, "ب"), ask: id });
    expect(deedsOf(table, "ب").right).toBe(1);
    expect(Object.values(deedsOf(table, "ب"))).toEqual([1, 1]);
    table.host({ type: "undo" });
    expect(deedsOf(table, "ب").right).toBe(0);
  });

  it("starts again on another evening", () => {
    const table = setTable();
    table.join("أ", "ب");
    answerAll(table, "quiz", ["أ", "ب"]);
    table.sleep(11 * HOUR_MS);
    expect(openTitles(table)).toBe("nothingPlayed");
    answerAll(table, "quiz", ["ب", "أ"]);
    expect(deedsOf(table, "أ").right).toBeUndefined();
  });
});

describe("the titles on stage", () => {
  const played = (...names: string[]) => {
    const table = setTable({ settings: { seats: 16 } });
    table.join(...names);
    answerAll(table, "quiz", names);
    return table;
  };

  it("need people, and something that was played", () => {
    const table = setTable();
    table.join("أ");
    expect(openTitles(table)).toBe("needsTwoPlayers");
    table.join("ب");
    expect(openTitles(table)).toBe("nothingPlayed");
  });

  it("come out one after another, and end by themselves", () => {
    const table = played("أ", "ب", "ج");
    expect(openTitles(table)).toBeNull();
    const { each, given, isOut } = titlesOn(table);
    expect([each, given.length, isOut]).toEqual([TITLE_MS, 3, false]);
    table.wait(each * 3);
    expect(titlesOn(table).isOut).toBe(true);
  });

  it("take no longer for a big table", () => {
    const table = played(...Array.from({ length: 16 }, (_, place) => `لاعب ${"أبتثجحخدذرزسشصضط"[place]}`));
    openTitles(table);
    const { opensAt, endsAt, given } = titlesOn(table);
    expect(given).toHaveLength(16);
    expect(endsAt - opensAt).toBeLessThanOrEqual(LONGEST_TITLES_MS);
  });

  it("are all shown at once for a host who does not wait, and for nobody else", () => {
    const table = played("أ", "ب");
    openTitles(table);
    const { id } = titlesOn(table);
    expect(table.act("أ", { type: "showTitles", titles: id })).toBe("notHost");
    expect(table.host({ type: "showTitles", titles: "old" })).toBe("movedOn");
    expect(table.host({ type: "showTitles", titles: id })).toBeNull();
    expect(titlesOn(table).isOut).toBe(true);
    expect(table.host({ type: "showTitles", titles: id })).toBe("movedOn");
  });

  it("give and take no points", () => {
    const table = played("أ", "ب");
    const before = table.points();
    openTitles(table);
    table.wait(HOUR_MS);
    expect(table.points()).toEqual(before);
  });
});
