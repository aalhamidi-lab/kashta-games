import { describe, expect, it } from "vitest";

import { COUNTDOWN_MS, HANDOVER_MS, PUZZLES_PER_ROUND, HUNTS_PER_ROUND, TRAVEL_MS } from "#game/index.ts";
import { balloonsOn, idOf, targetsOf, hit, huntOver } from "#game/test/hunt.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";
const GUESTS = ["سعد", "نورة", "خالد", "ريم"];

const seated = (guests = GUESTS) => {
  const table = setTable();
  table.present.clear();
  for (const name of guests) table.host({ type: "seat", name });
  openRound(table, "balloons");
  return table;
};

const endTurn = (table: Table) => {
  huntOver(table);
  table.host({ type: "next", ask: askOn(table).id });
};

const isPlaying = ({ game: { stage } }: Table) => stage?.kind === "round" && !stage.isOver;

// what: plays what is left of the round, and says who had a turn in it, in order.
const playOut = (table: Table, eachTurn: () => void = () => undefined) => {
  const played: string[] = [];
  while (isPlaying(table)) {
    played.push(balloonsOn(table).player ?? "nobody");
    eachTurn();
    endTurn(table);
  }
  return played;
};

const balloonsSeenBy = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "balloons") throw new Error("no balloons in view");
  return stage.ask;
};

const passTurn = (table: Table) => table.host({ type: "passTurn", ask: askOn(table).id });

describe("one phone that goes around", () => {
  it("gives everyone a sky of their own in each round, in an order that changes", () => {
    const table = seated();
    const playRound = () =>
      playOut(table, () => {
        const { player, opensAt } = balloonsOn(table);
        expect(balloonsSeenBy(table, HOST)).toMatchObject({ canPlay: true, player });
        expect(opensAt - table.now).toBeLessThanOrEqual(HANDOVER_MS);
        hit(table, HOST, targetsOf(table, true)[0] ?? -1);
        huntOver(table);
        expect(table.untilNext()).toBe(false);
      });
    const first = playRound();
    openRound(table, "balloons");
    const second = playRound();
    openRound(table, "balloons");
    const orders = [first, second, playRound()];
    for (const order of orders) expect(new Set(order).size).toBe(GUESTS.length);
    expect(new Set(orders.map(order => order.join(" "))).size).toBeGreaterThan(1);
    expect(table.points()).toEqual([6, 6, 6, 6]);
  });

  it("counts the turns, and gives every person the same speed", () => {
    const table = seated();
    const flights = new Set<number>();
    const counts: unknown[] = [];
    playOut(table, () => {
      const { stage } = table.game;
      if (stage?.kind === "round") counts.push([stage.no, stage.total]);
      flights.add(balloonsOn(table).lasts);
    });
    expect(counts).toEqual(GUESTS.map((_, place) => [place + 1, GUESTS.length]));
    expect(flights.size).toBe(1);
  });

  it("passes over whoever left before their turn", () => {
    const table = seated();
    const { stage } = table.game;
    const [next = ""] = stage?.kind === "round" ? stage.queue : [];
    table.host({ type: "unseat", person: next });
    const played = playOut(table);
    expect(played).toHaveLength(3);
    expect(played).not.toContain(next);
  });

  it("gives whoever comes in the middle one turn as well, at the end", () => {
    const table = seated();
    endTurn(table);
    table.join("بدر");
    table.host({ type: "seat", name: "دانة" });
    expect(table.game.stage).toMatchObject({ no: 2, total: GUESTS.length + 2 });
    const played = playOut(table, () => {
      const isOwnPhone = balloonsOn(table).player === idOf(table, "بدر");
      expect(balloonsSeenBy(table, "بدر").canPlay).toBe(isOwnPhone);
      expect(balloonsSeenBy(table, HOST).canPlay).toBe(!isOwnPhone);
    });
    expect(played.slice(-2)).toEqual([idOf(table, "بدر"), idOf(table, "دانة")]);
    expect(new Set(played).size).toBe(GUESTS.length + 1);
    expect(played).toHaveLength(GUESTS.length + 1);
  });

  it("goes on when somebody sits down after the last turn, before the results", () => {
    const table = seated(["سعد", "نورة"]);
    endTurn(table);
    huntOver(table);
    table.join("بدر");
    table.host({ type: "next", ask: askOn(table).id });
    expect(balloonsOn(table).player).toBe(idOf(table, "بدر"));
    endTurn(table);
    expect(isPlaying(table)).toBe(false);
  });

  it("gives whoever left and came back the turn they missed, and never a second one", () => {
    const table = seated();
    const { player: first } = balloonsOn(table);
    const { stage } = table.game;
    const [next = ""] = stage?.kind === "round" ? stage.queue : [];
    const comeBack = (id: string | null) => {
      const name = table.game.people.find(person => person.id === id)?.name ?? "";
      table.host({ type: "unseat", person: id ?? "" });
      table.host({ type: "seat", name });
    };
    endTurn(table);
    comeBack(first);
    comeBack(next);
    const played = playOut(table);
    expect(played).not.toContain(first);
    expect(played.at(-1)).toBe(next);
    expect(played).toHaveLength(GUESTS.length - 1);
  });

  it.each([
    ["while the phone is on its way", 1000],
    ["while the balloons fly", HANDOVER_MS + 5000],
  ])("goes on to the next player when the one in turn leaves %s, and does not count that turn", (_, wait) => {
    const table = seated();
    endTurn(table);
    const { player } = balloonsOn(table);
    table.wait(wait);
    table.host({ type: "unseat", person: player ?? "" });
    expect(balloonsOn(table)).toMatchObject({ opensAt: table.now + HANDOVER_MS, isRevealed: false, hits: {} });
    expect(table.game.stage).toMatchObject({ no: 2, total: 3 });
    const rest = playOut(table);
    expect(rest).toHaveLength(2);
    expect(rest).not.toContain(player);
  });

  it("ends the round when the last one in turn leaves, and closes it when nobody has played", () => {
    const table = seated(["سعد", "نورة"]);
    endTurn(table);
    table.host({ type: "unseat", person: balloonsOn(table).player ?? "" });
    expect(table.game.stage).toMatchObject({ isOver: true });

    const alone = seated(["سعد"]);
    alone.host({ type: "unseat", person: balloonsOn(alone).player ?? "" });
    expect(alone.game.stage).toBeNull();
  });

  it("puts off the turn of whoever stepped out, and still gives everyone one turn", () => {
    const table = seated();
    const { player: first } = balloonsOn(table);
    endTurn(table);
    const { player, id } = balloonsOn(table);
    expect(passTurn(table)).toBeNull();
    expect(balloonsOn(table).player).not.toBe(player);
    expect(table.host({ type: "passTurn", ask: id })).toBe("movedOn");
    const played = [first, ...playOut(table)];
    expect(played.at(-1)).toBe(player);
    expect(played).toHaveLength(GUESTS.length);
    expect(new Set(played).size).toBe(GUESTS.length);
  });

  it("does not put off a turn that has begun, nor the last one", () => {
    const table = seated(["سعد", "نورة"]);
    expect(passTurn(table)).toBe("movedOn");
    endTurn(table);
    expect(passTurn(table)).toBe("movedOn");
  });

  it("is only for the one whose turn it is", () => {
    const table = setTable();
    table.join("أ");
    table.host({ type: "seat", name: "ضيف" });
    openRound(table, "balloons");
    playOut(table, () => {
      const isGuest = balloonsOn(table).player === idOf(table, "ضيف");
      const [right = -1] = targetsOf(table, true);
      expect(hit(table, isGuest ? "أ" : HOST, right)).toBe("notYourTurn");
      expect(hit(table, isGuest ? HOST : "أ", right)).toBeNull();
    });
    expect(table.points()).toEqual([2, 2]);
  });

  it("tells a phone that came late the same as the others, once the sky is empty", () => {
    const table = seated();
    table.join("بدر");
    const [right = -1] = targetsOf(table, true);
    const [wrong = -1] = targetsOf(table, false);
    for (const place of [right, wrong].sort((a, b) => a - b)) hit(table, HOST, place);
    expect(balloonsSeenBy(table, "بدر")).toMatchObject({ canPlay: false, mine: [], points: 0 });
    expect(balloonsSeenBy(table, HOST).mine).toHaveLength(2);
    huntOver(table);
    expect(balloonsSeenBy(table, "بدر").mine).toEqual(balloonsSeenBy(table, HOST).mine);
    expect(balloonsSeenBy(table, "screen").mine).toHaveLength(2);
  });

  it("stays with somebody who plays alone, for a whole round that gets harder like any other", () => {
    const table = seated(["سعد"]);
    const waits: number[] = [];
    const flights: number[] = [];
    const played = playOut(table, () => {
      waits.push(balloonsOn(table).opensAt - table.now);
      flights.push(balloonsOn(table).lasts);
      expect(hit(table, HOST, targetsOf(table, true)[0] ?? -1)).toBeNull();
    });
    expect(played).toEqual(Array.from({ length: HUNTS_PER_ROUND }, () => idOf(table, "سعد")));
    expect(Math.max(...waits)).toBe(COUNTDOWN_MS);
    expect(flights).toEqual([...flights].sort((a, b) => b - a));
    expect(new Set(flights).size).toBe(HUNTS_PER_ROUND);

    const levels: number[] = [];
    openRound(table, "globe");
    while (isPlaying(table)) {
      const ask = askOn(table);
      if (ask.kind === "globe") levels.push(ask.level);
      table.wait(ask.endsAt - table.now + TRAVEL_MS);
      table.host({ type: "next", ask: ask.id });
    }
    expect(levels).toEqual([1, 1, 2, 2, 3]);
    expect(levels).toHaveLength(PUZZLES_PER_ROUND);
  });

  it("goes around as soon as somebody sits down beside whoever played alone", () => {
    const table = seated(["سعد"]);
    endTurn(table);
    table.host({ type: "seat", name: "نورة" });
    expect(table.game.stage).toMatchObject({ no: 2, total: 3 });
    endTurn(table);
    expect(balloonsOn(table)).toMatchObject({ player: idOf(table, "نورة"), opensAt: table.now + HANDOVER_MS });
    endTurn(table);
    expect(isPlaying(table)).toBe(false);
  });

  it("is not needed when two phones can play together, and asks for players when there are none", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "seat", name: "ضيف" });
    openRound(table, "balloons");
    expect(balloonsOn(table).player).toBeNull();
    expect(hit(table, HOST, targetsOf(table, true)[0] ?? -1)).toBe("notSeated");

    const empty = setTable();
    empty.host({ type: "segment", segment: "balloons" });
    expect(empty.host({ type: "startRound" })).toBe("noPlayers");
  });
});
