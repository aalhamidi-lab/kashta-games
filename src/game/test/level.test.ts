import { describe, expect, it } from "vitest";

import type { Bank } from "#content/schema.ts";
import { drawFresh } from "#game/chance.ts";
import { PLAYABLE, type Segment } from "#game/index.ts";
import { phoneOf } from "#game/test/party.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const LEVELS = [1, 2, 3] as const;
type Chosen = (typeof LEVELS)[number] | null;

const NAMES = ["أ", "ب", "ج", "د"];
// why: a verse, faces from the table and a kind word have no level of their own, and pictures are hard by their number.
const UNGRADED = new Set<Segment>(["verse", "whack", "kind", "recall"]);
const GRADED = PLAYABLE.filter(segment => !UNGRADED.has(segment));

const levelsIn = ({ images: _images, removed: _removed, ...decks }: Bank) =>
  new Map(
    Object.values(decks).flatMap(items => items.map(({ id, level }): [string, number | null] => [id, level ?? null]))
  );

const begin = (table: Table, segment: Segment) => {
  table.host({ type: "segment", segment });
  if (table.host({ type: "startRound" }) !== null) table.host({ type: "draw", after: null });
  const { stage } = table.game;
  if (stage?.kind === "bomb") table.host({ type: "push", game: stage.id, step: `${stage.step}${stage.no}` });
  if (stage?.kind === "taboo")
    table.act(phoneOf(table, stage.speaker), { type: "describe", game: stage.id, no: stage.no });
};

const drawnBy = (segment: Segment, level: Chosen, seed: number) => {
  const table = setTable({ settings: { level }, seed });
  table.join(...NAMES);
  begin(table, segment);
  const levels = levelsIn(table.bank);
  const { signs: _signs, ...used } = table.game.used;
  return Object.values(used)
    .flat()
    .map(id => levels.get(id.split(":")[0] ?? id));
};

const first = (segment: "balloons" | "whack" | "recall" | "search" | "verse", level: Chosen) => {
  const table = setTable({ settings: { level } });
  table.join(...NAMES);
  openRound(table, segment);
  return askOn(table);
};

describe("the level that the host chose", () => {
  it.each(GRADED)("decides what %s draws", segment => {
    for (const level of LEVELS) {
      for (const seed of [1, 2, 3, 4]) {
        const drawn = drawnBy(segment, level, seed);
        expect(drawn.length).toBeGreaterThan(0);
        expect(new Set(drawn)).toEqual(new Set([level]));
      }
    }
  });

  it("goes on to the nearest level when its own is used up, and to everything only in the end", () => {
    const items = [1, 1, 2, 3].map((level, place) => ({ id: `t-${place}`, level }));
    let used: string[] = [];
    const levels = items.map(() => {
      const drawn = drawFresh({ items, used, level: 3, random: () => 0.5 });
      ({ used = [] } = drawn ?? {});
      return drawn?.item.level;
    });
    expect(levels).toEqual([3, 2, 1, 1]);
    expect(drawFresh({ items, used, level: 3, random: () => 0.5 })?.item.level).toBe(3);
  });

  it("makes the games of the hand and the eye faster and larger, one level after the other", () => {
    const pace = (segment: "balloons" | "whack") =>
      LEVELS.map(level => {
        const ask = first(segment, level);
        return ask.kind === "balloons" || ask.kind === "whack" ? ask.lasts : 0;
      });
    for (const [easy = 0, medium = 0, hard = 0] of [pace("balloons"), pace("whack")]) {
      expect(easy).toBeGreaterThan(medium);
      expect(medium).toBeGreaterThan(hard);
      expect(hard).toBeGreaterThan(1000);
    }
    const looked = LEVELS.map(level => {
      const ask = first("recall", level);
      return ask.kind === "recall" ? ask.looked.length : 0;
    });
    const hidden = LEVELS.map(level => {
      const ask = first("search", level);
      return ask.kind === "search" ? ask.words.length : 0;
    });
    expect({ looked, hidden }).toEqual({ looked: [5, 6, 8], hidden: [4, 5, 6] });
  });

  it("gives a verse more endings to choose from, and leaves it as it was when none is chosen", () => {
    const endings = [null, ...LEVELS].map(level => {
      const ask = first("verse", level);
      return ask.kind === "choice" ? ask.options.length : 0;
    });
    expect(endings).toEqual([4, 3, 5, 6]);
  });
});
