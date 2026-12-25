import { describe, expect, it } from "vitest";

import { CALL_MS, FACE_NAMES, HANDOVER_MS, HUNTS_PER_ROUND, POTS, PUZZLE_REVEAL_MS } from "#game/index.ts";
import { board, hit, hitAllRight, huntOver, idOf, targetsOf } from "#game/test/hunt.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const SEEDS = Array.from({ length: 60 }, (_, place) => place + 1);
const NAMES = ["سعد", "نورة", "خالد", "هند", "فهد", "ريم", "بدر", "لمى", "ماجد"];

const boardOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "whack") throw new Error("no pots on stage");
  return ask;
};

const tableOf = (names: string[], seed = 7) => {
  const table = setTable({ seed });
  table.join(...names);
  openRound(table, "whack");
  return table;
};

const signedOn = (table: Table) => {
  const { heads, signs } = boardOn(table);
  return signs.map(({ head }) => heads[head]?.person ?? null);
};

// what: whoever the signs named, board after board, for this many rounds.
const signedIn = (table: Table, rounds: number) => {
  const names: (string | null)[] = [];
  for (const _ of Array.from({ length: rounds })) {
    openRound(table, "whack");
    for (const no of [1, 2, 3]) {
      expect(table.game.stage).toMatchObject({ no });
      names.push(...signedOn(table));
      huntOver(table);
      table.wait(PUZZLE_REVEAL_MS);
    }
  }
  return names;
};

describe("hit your friends", () => {
  it("never brings out a character that is called like somebody at the table", () => {
    for (const seed of SEEDS) {
      const { heads } = boardOn(tableOf(["حبحب", "الرمان", "بصله"], seed));
      const characters = heads.filter(({ person }) => person === null).map(({ face }) => FACE_NAMES[face]);
      expect(characters).toHaveLength(3);
      expect(characters).not.toContain("حبحب");
      expect(characters).not.toContain("بصلة");
    }
  });

  it("gives two for whoever is on the sign and takes two for anybody else, and never goes below nothing", () => {
    const table = tableOf(["أ", "ب"]);
    const [first = -1, second = -1] = targetsOf(table, true);
    const [wrong = -1, worse = -1] = targetsOf(table, false);
    hit(table, "ب", wrong);
    hit(table, "أ", first);
    hit(table, "أ", second);
    hit(table, "ب", second);
    expect(board(table)).toEqual([4, 2]);
    hit(table, "أ", worse);
    expect(board(table)).toEqual([2, 2]);
    huntOver(table);
    expect(table.points()).toEqual([2, 2]);
  });

  it("makes right whoever is on the sign that hangs at that moment, and nobody else", () => {
    for (const seed of SEEDS) {
      const { signs, targets, lasts } = boardOn(tableOf(NAMES.slice(0, 5), seed));
      for (const { head, after, isRight } of targets) {
        const now = [...signs].reverse().find(({ from }) => from <= after);
        const next = signs.find(({ from }) => from > after);
        expect(isRight).toBe(head === now?.head);
        // why: whoever is up while the sign changes would be right for one eye and wrong for the other.
        expect(after + lasts).toBeLessThanOrEqual(next?.from ?? Infinity);
        expect(after).toBeGreaterThanOrEqual((now?.from ?? 0) + CALL_MS);
      }
    }
  });

  it("puts one face at a time in each pot, and more wrong ones than right ones on the board", () => {
    for (const seed of SEEDS) {
      const table = tableOf(NAMES, seed);
      const { targets, lasts } = boardOn(table);
      for (const [place, { pot, after }] of targets.entries()) {
        const before = targets.slice(0, place).filter(target => target.pot === pot);
        expect(Math.max(0, ...before.map(target => target.after + lasts))).toBeLessThanOrEqual(after);
        expect(pot).toBeLessThan(POTS);
      }
      const moments = targets.map(({ after }) => after);
      expect(moments).toEqual([...moments].sort((a, b) => a - b));
      expect(targetsOf(table, false).length).toBeGreaterThan(targetsOf(table, true).length);
      expect(targets.at(-1)?.isRight).toBe(true);
    }
  });

  it("gives everyone the same number of right ones, whatever the board", () => {
    const counts = new Set(SEEDS.map(seed => targetsOf(tableOf(NAMES, seed), true).length));
    expect([...counts]).toEqual([10]);
  });

  it("hardly pays for hitting everybody in sight", () => {
    const shares = SEEDS.map(seed => {
      const table = tableOf(["أ", "ب"], seed);
      for (const place of boardOn(table).targets.keys()) hit(table, "أ", place);
      return (board(table)[0] ?? 0) / (targetsOf(table, true).length * 2);
    });
    expect(shares.reduce((sum, share) => sum + share, 0) / shares.length).toBeLessThan(0.35);
  });

  it("ends when nobody has a right one left to hit, and gets faster from board to board", () => {
    const table = tableOf(["أ", "ب"]);
    const speeds: number[] = [];
    for (const no of [1, 2, 3]) {
      expect(table.game.stage).toMatchObject({ no, total: HUNTS_PER_ROUND, isOver: false });
      const { lasts, opensAt } = boardOn(table);
      table.wait(opensAt - table.now);
      speeds.push(lasts);
      hitAllRight(table, "أ", "ب");
      expect(boardOn(table).isRevealed).toBe(true);
      table.wait(PUZZLE_REVEAL_MS);
    }
    expect(speeds).toEqual([...speeds].sort((a, b) => b - a));
    expect(new Set(speeds).size).toBe(HUNTS_PER_ROUND);
    expect(table.game.stage).toMatchObject({ isOver: true });
  });

  it("counts how often each of them was hit, and tells it once the board is over", () => {
    const table = tableOf(["أ", "ب", "ج"]);
    const [right = -1] = targetsOf(table, true);
    const beaten = () => {
      const { stage } = table.view("أ");
      return stage?.kind === "round" && stage.ask.kind === "whack" ? stage.ask.beaten : null;
    };
    hit(table, "أ", right);
    hit(table, "ب", right);
    expect(beaten()).toBeNull();
    const { heads, targets } = boardOn(table);
    huntOver(table);
    expect(beaten()).toEqual(heads.map((_, head) => (head === targets[right]?.head ? 2 : 0)));
  });
});

describe("whoever is on the signs", () => {
  it("is everyone equally often, in an order that chance makes", () => {
    const orders = new Set<string>();
    for (const seed of SEEDS.slice(0, 12)) {
      const names = NAMES.slice(0, 3 + (seed % 7));
      const table = setTable({ seed });
      table.join(...names);
      const signed = signedIn(table, 3);
      expect(signed).not.toContain(null);
      for (const until of signed.keys()) {
        const had = table.game.people.map(({ id }) => signed.slice(0, until + 1).filter(name => name === id).length);
        expect(Math.max(...had) - Math.min(...had)).toBeLessThanOrEqual(1);
      }
      orders.add(signed.slice(0, 3).join());
    }
    expect(orders.size).toBeGreaterThan(6);
  });

  it("is never the same one twice on one board, and no two on it look alike", () => {
    for (const seed of SEEDS) {
      const table = setTable({ seed });
      table.join(...Array.from({ length: 24 }, (_, place) => `لاعب ${place}`));
      openRound(table, "whack");
      const { heads, signs } = boardOn(table);
      expect(new Set(signs.map(({ head }) => head)).size).toBe(signs.length);
      expect(new Set(heads.map(({ face }) => face)).size).toBe(heads.length);
      expect(heads.every(({ person }) => person !== null)).toBe(true);
    }
  });

  it("comes with characters who are not at the table when only a few are", () => {
    const table = tableOf(["سعد", "نورة"]);
    const { heads } = boardOn(table);
    expect(heads).toHaveLength(6);
    expect(new Set(heads.map(({ face }) => face)).size).toBe(6);
    const [saad, noura] = [idOf(table, "سعد"), idOf(table, "نورة")];
    expect(signedOn(table)).toEqual(expect.arrayContaining([saad, noura, null]));
    expect(heads.filter(({ person }) => person === null).map(({ name }) => name)).toEqual([null, null, null, null]);
  });

  it("leaves out whoever has left, and lets in whoever has just come", () => {
    const table = setTable();
    table.join(...NAMES.slice(0, 4));
    const gone = idOf(table, "سعد");
    table.act("سعد", { type: "leave" });
    table.join("ضيف");
    const signed = signedIn(table, 2);
    expect(signed).not.toContain(gone);
    expect(signed).toContain(idOf(table, "ضيف"));
  });
});

describe("the pots with one phone", () => {
  it("go around, with the same speed and as many right ones for everyone", () => {
    const table = setTable();
    for (const name of NAMES.slice(0, 4)) table.host({ type: "seat", name });
    openRound(table, "whack");
    const played = new Set<string | null>();
    const speeds = new Set<number>();
    while (table.game.stage?.kind === "round" && !table.game.stage.isOver) {
      const { player, lasts, id, opensAt } = boardOn(table);
      played.add(player);
      speeds.add(lasts);
      if (played.size > 1) expect(opensAt - table.now).toBe(HANDOVER_MS);
      table.wait(opensAt - table.now);
      expect(hit(table, "host-phone", targetsOf(table, true)[0] ?? -1)).toBeNull();
      huntOver(table);
      table.host({ type: "next", ask: id });
    }
    expect(table.game.stage).toMatchObject({ no: 4, total: 4 });
    expect(played).toEqual(new Set(table.game.people.map(({ id }) => id)));
    expect(speeds.size).toBe(1);
    expect(table.points()).toEqual([2, 2, 2, 2]);
  });

  it("stay with somebody who plays alone, for a whole round", () => {
    const table = setTable();
    table.host({ type: "seat", name: "سعد" });
    openRound(table, "whack");
    expect(table.game.stage).toMatchObject({ no: 1, total: HUNTS_PER_ROUND, queue: [] });
    expect(boardOn(table).player).toBe(idOf(table, "سعد"));
    expect(signedOn(table)).toContain(idOf(table, "سعد"));
  });
});
