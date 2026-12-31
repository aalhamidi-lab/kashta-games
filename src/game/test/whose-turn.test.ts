import { describe, expect, it } from "vitest";

import type { TalkDeck } from "#game/index.ts";
import { setTable, turnOn, type Table } from "#game/test/table.ts";

const GROUP = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح"];
const SEEDS = Array.from({ length: 40 }, (_, place) => place * 977 + 1);
const SIZES = [2, 3, 5, 8];
const TABLES = SIZES.flatMap(size => SEEDS.map(seed => ({ size, seed })));

const tableIn = (deck: TalkDeck, { size, seed }: { size: number; seed: number }) => {
  const table = setTable({ seed });
  table.join(...GROUP.slice(0, size));
  table.host({ type: "segment", segment: deck });
  return table;
};

const nameOf = (table: Table, id: string) => table.game.people.find(person => person.id === id)?.name ?? "nobody";

const draw = (table: Table) => {
  table.host({ type: "draw", after: table.game.stage?.id ?? null });
  const { topic, speaker } = turnOn(table);
  return { speaker: nameOf(table, speaker), friend: topic.kind === "friend" ? nameOf(table, topic.person) : null };
};

const talk = (table: Table) => {
  const { id } = turnOn(table);
  table.host({ type: "begin", turn: id });
  table.host({ type: "finish", turn: id });
  for (const { name } of table.game.people) table.act(name, { type: "rate", turn: id, value: 5 });
  table.settle();
};

const turns = (table: Table, count: number) =>
  Array.from({ length: count }, () => {
    const drawn = draw(table);
    talk(table);
    return drawn;
  });

const speakers = (table: Table, count: number) => turns(table, count).map(({ speaker }) => speaker);
const sorted = (names: (string | null)[]) => [...names].sort((one, other) => (one ?? "").localeCompare(other ?? ""));
const everyone = (size: number) => sorted(GROUP.slice(0, size));

describe("whose turn it is", () => {
  it.each(TABLES)("gives $size people one turn each in every lap, seed $seed", ({ size, seed }) => {
    const table = tableIn("talk", { size, seed });
    const laps = [speakers(table, size), speakers(table, size), speakers(table, size)];
    expect(laps.map(sorted)).toEqual(laps.map(() => everyone(size)));

    const order = laps.flat();
    expect(order.every((name, place) => name !== order[place + 1])).toBe(true);
  });

  it("makes a new order every time, and anyone may be the first", () => {
    const games = SEEDS.map(seed => {
      const table = tableIn("talk", { size: 4, seed });
      return { first: speakers(table, 4).join(), second: speakers(table, 4).join() };
    });
    const starters = games.map(({ first }) => first.charAt(0));
    for (const name of GROUP.slice(0, 4)) {
      expect(starters.filter(starter => starter === name).length).toBeGreaterThanOrEqual(4);
    }
    expect(games.filter(({ first, second }) => first === second).length).toBeLessThan(SEEDS.length / 4);
  });

  it.each(SEEDS)("starts another segment with whoever has not talked yet, seed %i", seed => {
    const table = tableIn("talk", { size: 6, seed });
    const early = speakers(table, 2);
    table.host({ type: "segment", segment: "story" });
    const story = speakers(table, 6);
    expect(sorted(story)).toEqual(everyone(6));
    expect(sorted(story.slice(4))).toEqual(sorted(early));
  });

  it.each(TABLES)("lets $size people give and hear one kind word in every lap, seed $seed", ({ size, seed }) => {
    const table = tableIn("kind", { size, seed });
    for (const lap of [turns(table, size), turns(table, size), turns(table, size)]) {
      expect(sorted(lap.map(({ speaker }) => speaker))).toEqual(everyone(size));
      expect(sorted(lap.map(({ friend }) => friend))).toEqual(everyone(size));
      expect(lap.every(({ speaker, friend }) => speaker !== friend)).toBe(true);
    }
  });

  it("still owes a turn that was left before it began", () => {
    for (const seed of SEEDS) {
      const table = tableIn("wisdom", { size: 4, seed });
      draw(table);
      table.host({ type: "segment", segment: "wisdom" });
      expect(sorted(speakers(table, 4))).toEqual(everyone(4));
    }
  });

  it("leaves whoever stepped out to the end of the lap, with the same topic for the next one", () => {
    for (const seed of SEEDS) {
      const table = tableIn("story", { size: 5, seed });
      const { speaker: away } = draw(table);
      const { topic } = turnOn(table);
      expect(draw(table).speaker).not.toBe(away);
      expect(turnOn(table).topic).toEqual(topic);
      talk(table);
      const rest = speakers(table, 4);
      expect(rest.at(-1)).toBe(away);
      expect(new Set(rest).size).toBe(4);
    }
  });

  it("calls them again while their phone is open, and does not wait for ever once it is closed", () => {
    for (const seed of SEEDS) {
      const table = tableIn("story", { size: 3, seed });
      const { speaker: away } = draw(table);
      draw(table);
      talk(table);
      speakers(table, 1);
      expect(draw(table).speaker).toBe(away);
      expect(draw(table).speaker).toBe(away);
      table.drop(away);
      table.host({ type: "miss", stage: turnOn(table).id, person: turnOn(table).speaker });
      expect(table.game.stage).toBeNull();
      table.host({ type: "draw", after: null });
      talk(table);
      expect(table.view("أ").stage).toMatchObject({ left: 2 });
    }
  });

  it("gives a late arrival one turn in the lap that is on, and nobody a second one for coming back", () => {
    for (const seed of SEEDS) {
      const table = tableIn("talk", { size: 4, seed });
      const [first = ""] = speakers(table, 5).slice(4);
      table.act(first, { type: "leave" });
      table.join(first, "هـ");
      expect(sorted([first, ...speakers(table, 4)])).toEqual(everyone(5));
    }
  });

  it("tells how many are still owed a turn", () => {
    const table = tableIn("talk", { size: 3, seed: 5 });
    const left = Array.from({ length: 4 }, () => {
      speakers(table, 1);
      return table.view("أ").stage;
    });
    expect(left).toMatchObject([{ left: 2 }, { left: 1 }, { left: 0 }, { left: 2 }]);
  });
});
