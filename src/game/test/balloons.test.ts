import { describe, expect, it } from "vitest";

import { HANDOVER_MS, LANES, PUZZLE_REVEAL_MS, SETTLE_MS, SKIES_PER_ROUND } from "#game/index.ts";
import { balloonsOn, board, idOf, placesOf, pop, popAllRight, skyOver } from "#game/test/sky.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const SEEDS = Array.from({ length: 60 }, (_, place) => place + 1);

const tableOf = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  openRound(table, "balloons");
  return table;
};

describe("pop the balloon", () => {
  it("gives two for a right one, takes two for a wrong one, and never goes below nothing", () => {
    const table = tableOf("أ", "ب");
    const [first = -1, second = -1] = placesOf(table, true);
    const [wrong = -1, worse = -1] = placesOf(table, false);
    pop(table, "ب", wrong);
    expect(board(table)).toEqual([0, 0]);
    pop(table, "أ", first);
    pop(table, "أ", second);
    pop(table, "ب", second);
    expect(board(table)).toEqual([4, 2]);
    pop(table, "أ", worse);
    expect(board(table)).toEqual([2, 2]);
    skyOver(table);
    expect(table.points()).toEqual([2, 2]);
  });

  it("says what each pop changed, which is nothing for a wrong one while there is nothing to take", () => {
    const table = tableOf("أ", "ب");
    const right = placesOf(table, true).at(-1) ?? -1;
    const [wrong = -1] = placesOf(table, false);
    pop(table, "أ", wrong);
    pop(table, "أ", right);
    const { stage } = table.view("أ");
    expect(stage).toMatchObject({
      ask: {
        points: 2,
        mine: [
          { balloon: wrong, isRight: false, points: 0 },
          { balloon: right, isRight: true, points: 2 },
        ],
      },
    });
  });

  it("adds two for a right one even after many wrong ones", () => {
    const table = tableOf("أ", "ب");
    const right = placesOf(table, true);
    const early = placesOf(table, false).filter(place => place < (right.at(-1) ?? 0));
    for (const place of early) pop(table, "أ", place);
    expect(board(table)).toEqual([0, 0]);
    pop(table, "أ", right.at(-1) ?? -1);
    expect(board(table)).toEqual([2, 0]);
  });

  it("hardly pays for popping everything in sight", () => {
    const shares = SEEDS.map(seed => {
      const table = setTable({ seed });
      table.join("أ", "ب");
      openRound(table, "balloons");
      const { balloons } = balloonsOn(table);
      for (const place of balloons.keys()) pop(table, "أ", place);
      return (board(table)[0] ?? 0) / (placesOf(table, true).length * 2);
    });
    expect(shares.reduce((sum, share) => sum + share, 0) / shares.length).toBeLessThan(0.35);
  });

  it("counts a balloon by when the finger landed, and only while it is in the air", () => {
    const table = tableOf("أ", "ب");
    const [place = -1] = placesOf(table, true).slice(1);
    const { opensAt, flight, balloons, id } = balloonsOn(table);
    const leaves = opensAt + (balloons[place]?.after ?? 0);
    const at = (moment: number) => table.act("أ", { type: "pop", ask: id, balloon: place, at: moment });
    table.wait(leaves + flight + 5000 - table.now);
    expect(at(leaves - 1000)).toBe("tooEarly");
    expect(at(leaves + flight + 1000)).toBe("late");
    expect(at(leaves + flight - 100)).toBeNull();
    expect(at(leaves + flight - 50)).toBe("alreadyAnswered");
  });

  it("does not believe a finger that lands in the future", () => {
    const table = tableOf("أ", "ب");
    const last = balloonsOn(table).balloons.length - 1;
    expect(table.act("أ", { type: "pop", ask: askOn(table).id, balloon: last, at: table.now + 60_000 })).toBe(
      "tooEarly"
    );
    expect(table.act("أ", { type: "pop", ask: askOn(table).id, balloon: last + 1, at: table.now })).toBe("movedOn");
  });

  it("still takes a pop that was on its way when the sky emptied, and none after the end is out", () => {
    const table = tableOf("أ", "ب");
    const { balloons, endsAt } = balloonsOn(table);
    const last = balloons.length - 1;
    table.wait(endsAt + SETTLE_MS / 2 - table.now);
    expect(table.act("أ", { type: "pop", ask: askOn(table).id, balloon: last, at: endsAt - 200 })).toBeNull();
    table.wait(SETTLE_MS);
    expect(balloonsOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([2, 0]);
    expect(table.act("ب", { type: "pop", ask: askOn(table).id, balloon: last, at: endsAt - 200 })).toBe("late");
  });

  it("ends when nobody has a right one left to pop", () => {
    const table = tableOf("أ", "ب");
    popAllRight(table, "أ", "ب");
    expect(balloonsOn(table).isRevealed).toBe(true);
    const { length } = placesOf(table, true);
    expect(table.points()).toEqual([length * 2, length * 2]);
  });

  it("shows which were right at the end, then goes on by itself to a new topic, each faster than the last", () => {
    const table = tableOf("أ", "ب");
    const topics = new Set<string>();
    const flights: number[] = [];
    for (const no of [1, 2, 3]) {
      expect(table.game.stage).toMatchObject({ no, total: SKIES_PER_ROUND, isOver: false });
      topics.add(balloonsOn(table).topic);
      flights.push(balloonsOn(table).flight);
      skyOver(table);
      expect(table.view("أ").stage).toMatchObject({ ask: { right: placesOf(table, true) } });
      table.wait(PUZZLE_REVEAL_MS);
    }
    expect(topics.size).toBe(3);
    expect(flights).toEqual([...flights].sort((a, b) => b - a));
    expect(new Set(flights).size).toBe(3);
    expect(table.game.stage).toMatchObject({ isOver: true });
  });
});

describe("the sky", () => {
  const skies = (): Table[] =>
    SEEDS.map(seed => {
      const table = setTable({ seed });
      table.join("أ", "ب");
      openRound(table, "balloons");
      return table;
    });

  it("never lets one balloon cover another", () => {
    for (const table of skies()) {
      const { balloons, flight } = balloonsOn(table);
      for (const lane of Array.from({ length: LANES }, (_, place) => place)) {
        const starts = balloons.filter(balloon => balloon.lane === lane).map(({ after }) => after);
        const gaps = starts.slice(1).map((after, place) => after - (starts[place] ?? 0));
        expect(Math.min(...gaps) / flight).toBeGreaterThan(0.3);
      }
    }
  });

  it("holds as many wrong ones as right ones at least, each word once, and a right one at the end", () => {
    for (const table of skies()) {
      const { balloons, endsAt, opensAt } = balloonsOn(table);
      const right = placesOf(table, true);
      expect(placesOf(table, false).length).toBeGreaterThanOrEqual(right.length);
      expect(new Set(balloons.map(({ word }) => word)).size).toBe(balloons.length);
      expect(right.at(-1)).toBe(balloons.length - 1);
      expect((endsAt - opensAt) / 1000).toBeGreaterThan(20);
      expect((endsAt - opensAt) / 1000).toBeLessThan(32);
    }
  });
});

describe("one phone that goes around", () => {
  const guests = ["سعد", "نورة", "خالد", "ريم"];

  const seated = (seed = 7) => {
    const table = setTable({ seed });
    table.present.clear();
    for (const name of guests) table.host({ type: "seat", name });
    return table;
  };

  const playRound = (table: Table) => {
    const order: string[] = [];
    openRound(table, "balloons");
    for (const no of guests.keys()) {
      const { player, opensAt } = balloonsOn(table);
      expect(table.game.stage).toMatchObject({ no: no + 1, total: guests.length });
      expect(table.view("host-phone").stage).toMatchObject({ ask: { canPop: true, player } });
      expect(opensAt - table.now).toBeLessThanOrEqual(HANDOVER_MS);
      order.push(player ?? "nobody");
      pop(table, "host-phone", placesOf(table, true)[0] ?? -1);
      skyOver(table);
      expect(table.untilNext()).toBe(false);
      table.host({ type: "next", ask: askOn(table).id });
    }
    expect(table.game.stage).toMatchObject({ isOver: true });
    return order;
  };

  it("gives everyone a sky of their own in each round, in an order that changes", () => {
    const table = seated();
    const orders = [playRound(table), playRound(table), playRound(table)];
    for (const order of orders) expect(new Set(order).size).toBe(guests.length);
    expect(new Set(orders.map(order => order.join(" "))).size).toBeGreaterThan(1);
    expect(table.points()).toEqual([6, 6, 6, 6]);
  });

  it("gives every person the same speed", () => {
    const table = seated();
    const flights = new Set<number>();
    openRound(table, "balloons");
    for (const _ of guests) {
      flights.add(balloonsOn(table).flight);
      skyOver(table);
      table.host({ type: "next", ask: askOn(table).id });
    }
    expect(flights.size).toBe(1);
  });

  it("passes over whoever left before their turn", () => {
    const table = seated();
    openRound(table, "balloons");
    const { stage } = table.game;
    const [next = ""] = stage?.kind === "round" ? stage.queue : [];
    table.host({ type: "unseat", person: next });
    const played: (string | null)[] = [];
    while (table.game.stage?.kind === "round" && !table.game.stage.isOver) {
      played.push(balloonsOn(table).player);
      skyOver(table);
      table.host({ type: "next", ask: askOn(table).id });
    }
    expect(played).toHaveLength(3);
    expect(played).not.toContain(next);
  });

  it("is only for the one whose turn it is", () => {
    const table = setTable();
    table.join("أ");
    table.host({ type: "seat", name: "ضيف" });
    openRound(table, "balloons");
    for (const _ of [1, 2]) {
      const { player } = balloonsOn(table);
      const isGuest = player === idOf(table, "ضيف");
      const [right = -1] = placesOf(table, true);
      expect(pop(table, isGuest ? "أ" : "host-phone", right)).toBe("notYourTurn");
      expect(pop(table, isGuest ? "host-phone" : "أ", right)).toBeNull();
      skyOver(table);
      table.host({ type: "next", ask: askOn(table).id });
    }
    expect(table.points()).toEqual([2, 2]);
  });

  it("is not needed when two phones can play together, and asks for players when there are none", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "seat", name: "ضيف" });
    openRound(table, "balloons");
    expect(balloonsOn(table).player).toBeNull();
    expect(pop(table, "host-phone", placesOf(table, true)[0] ?? -1)).toBe("notSeated");

    const empty = setTable();
    empty.host({ type: "segment", segment: "balloons" });
    expect(empty.host({ type: "startRound" })).toBe("noPlayers");
  });
});
