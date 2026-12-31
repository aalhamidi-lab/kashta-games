import { describe, expect, it } from "vitest";

import { boardAsks, HANDOVER_MS, HUNTS_PER_ROUND, TRAVEL_MS, type RoundKind } from "#game/index.ts";
import { balloonsOn, hit, huntOver, idOf, targetsOf } from "#game/test/hunt.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";

// what: phones that play at once, and people whom the phone of the host serves.
const tableOf = (phones: string[], guests: string[], segment: RoundKind = "balloons") => {
  const table = setTable({ settings: { level: null } });
  table.join(HOST, ...phones);
  for (const name of guests) table.host({ type: "seat", name });
  openRound(table, segment);
  return table;
};

const roundOn = (table: Table) => {
  const { stage } = table.game;
  if (stage?.kind !== "round") throw new Error("no round is on");
  return stage;
};

const isPlaying = ({ game: { stage } }: Table) => stage?.kind === "round" && !stage.isOver;

const askOver = (table: Table) => table.wait(askOn(table).endsAt + TRAVEL_MS - table.now);

const goOn = (table: Table) => table.host({ type: "next", ask: askOn(table).id });

const pointsOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.points ?? 0;

const playerOn = (table: Table) => ("player" in askOn(table) ? balloonsOn(table).player : null);

const playOut = (table: Table, eachBoard: () => void = () => undefined) => {
  const players: (string | null)[] = [];
  while (isPlaying(table)) {
    players.push(playerOn(table));
    eachBoard();
    huntOver(table);
    goOn(table);
  }
  return players;
};

describe("people without a phone, where the others play on theirs", () => {
  it.each([
    [1, 3],
    [2, 2],
    [3, 1],
    [4, 1],
  ])("play as many boards as everyone else: %i of them, %i boards each", (count, boards) => {
    const guests = ["ضيف", "ضيفة", "جدي", "جدتي"].slice(0, count);
    const table = tableOf(["أ"], guests);
    expect(roundOn(table).total).toBe(boardAsks("balloons", count));
    const players = playOut(table);
    expect(players).toHaveLength(boards * (1 + count));
    expect(players.filter(id => id === null)).toHaveLength(boards);
    for (const name of guests) expect(players.filter(id => id === idOf(table, name))).toHaveLength(boards);
  });

  it("changes nothing where everyone has a phone", () => {
    const table = tableOf(["أ"], []);
    const flights: number[] = [];
    expect(playOut(table, () => flights.push(balloonsOn(table).lasts))).toEqual([null, null, null]);
    expect(new Set(flights).size).toBe(HUNTS_PER_ROUND);
    expect(table.game.laps).toEqual({});
  });

  it("give nobody points before the guest has had the same board, as fast and as hard", () => {
    const table = tableOf(["أ"], ["ضيف"]);
    const { lasts } = balloonsOn(table);
    const [right = -1] = targetsOf(table, true);
    expect(hit(table, "أ", right)).toBeNull();
    huntOver(table);
    expect(pointsOf(table, "أ")).toBe(0);
    expect(table.view("أ").people.find(({ name }) => name === "أ")?.held).toBe(2);
    goOn(table);
    expect(balloonsOn(table)).toMatchObject({ player: idOf(table, "ضيف"), lasts, opensAt: table.now + HANDOVER_MS });
    expect(hit(table, "أ", targetsOf(table, true)[0] ?? -1)).toBe("notYourTurn");
    expect(hit(table, HOST, targetsOf(table, true)[0] ?? -1)).toBeNull();
    huntOver(table);
    expect([pointsOf(table, "أ"), pointsOf(table, "ضيف")]).toEqual([2, 2]);
  });

  it("leave time to give the phone back to a host who plays, and say so", () => {
    const table = tableOf(["أ"], ["ضيف"]);
    huntOver(table);
    goOn(table);
    huntOver(table);
    goOn(table);
    expect(balloonsOn(table)).toMatchObject({ player: null, opensAt: table.now + HANDOVER_MS });
    expect(table.view(HOST).stage).toMatchObject({ isBack: true });
  });

  it("hold back the points when the host stops before the guest, who goes first once the lap goes on", () => {
    const table = tableOf(["أ"], ["ضيف"]);
    hit(table, "أ", targetsOf(table, true)[0] ?? -1);
    huntOver(table);
    table.host({ type: "stopRound", round: roundOn(table).id });
    expect(pointsOf(table, "أ")).toBe(0);
    openRound(table, "balloons");
    expect(playOut(table)).toEqual([idOf(table, "ضيف")]);
    expect(pointsOf(table, "أ")).toBe(2);
  });

  it("are not waited for once the host says that they are not here", () => {
    const table = tableOf(["أ"], ["ضيف"]);
    hit(table, "أ", targetsOf(table, true)[0] ?? -1);
    huntOver(table);
    goOn(table);
    const person = idOf(table, "ضيف") ?? "";
    expect(table.host({ type: "miss", stage: roundOn(table).id, person })).toBeNull();
    expect(pointsOf(table, "أ")).toBe(2);
    expect(playOut(table)).toEqual([null, null]);
  });

  it("join the round when somebody seats them in the middle of a board", () => {
    const table = tableOf(["أ"], []);
    table.host({ type: "seat", name: "ضيف" });
    expect(roundOn(table)).toMatchObject({ total: 6 });
    huntOver(table);
    goOn(table);
    expect(balloonsOn(table).player).toBe(idOf(table, "ضيف"));
  });
});

describe("the search for words", () => {
  it("is one grid for each, and shows nobody else the letters of a guest", () => {
    const table = tableOf(["أ"], ["ضيف"], "search");
    expect(roundOn(table)).toMatchObject({ total: 2 });
    askOver(table);
    goOn(table);
    const seenBy = (device: string) => {
      const { stage } = table.view(device);
      return stage?.kind === "round" && stage.ask.kind === "search" ? stage.ask : null;
    };
    expect(seenBy("أ")).toMatchObject({ isHidden: true, letters: [] });
    expect(seenBy("television")).toMatchObject({ isHidden: true, letters: [] });
    expect(seenBy(HOST)).toMatchObject({ isHidden: false, canPlay: true });
    askOver(table);
    expect(seenBy("أ")?.letters.length).toBeGreaterThan(0);
    goOn(table);
    expect(isPlaying(table)).toBe(false);
  });
});

describe("a lap on the one phone there is", () => {
  const SEGMENTS = ["balloons", "whack", "globe", "sure", "search"] as const;
  const GUESTS = ["سعد", "نورة", "خالد"];

  const passAround = (segment: RoundKind) => {
    const table = setTable();
    table.present.clear();
    for (const name of GUESTS) table.host({ type: "seat", name });
    openRound(table, segment);
    return table;
  };

  const nowPlaying = (table: Table) => {
    const ask = askOn(table);
    return "player" in ask ? ask.player : null;
  };

  const playTurn = (table: Table) => {
    while (!askOn(table).isRevealed) if (!table.untilNext()) break;
    goOn(table);
  };

  it.each(SEGMENTS)("goes on after a cut in %s with whoever has not played, however the level changed", segment => {
    const table = passAround(segment);
    const first = nowPlaying(table);
    playTurn(table);
    table.host({ type: "stopRound", round: roundOn(table).id });
    expect(table.game.laps[segment]?.had).toEqual([first]);
    const { terms } = roundOn(table);
    table.host({ type: "settings", patch: { level: 3 } });
    openRound(table, segment);
    const rest: (string | null)[] = [];
    while (isPlaying(table)) {
      rest.push(nowPlaying(table));
      expect(roundOn(table).terms).toEqual(terms);
      playTurn(table);
    }
    expect(rest).toHaveLength(2);
    expect(rest).not.toContain(first);
    expect(table.game.laps).toEqual({});
  });

  it("is still open for everyone to see when whoever played took nothing, but only on its own page", () => {
    const table = passAround("globe");
    const first = nowPlaying(table);
    playTurn(table);
    table.host({ type: "stopRound", round: roundOn(table).id });
    const [lap] = table.view(HOST).laps;
    expect(lap).toMatchObject({ segment: "globe", hasPoints: false });
    expect(lap?.waiting).toHaveLength(2);
    expect(lap?.waiting).not.toContain(first);
    table.host({ type: "segment", segment: "quiz" });
    expect(table.view(HOST).laps).toEqual([]);
  });

  it("ends with its results when the last ones it waited for are not here", () => {
    const table = passAround("balloons");
    hit(table, HOST, targetsOf(table, true)[0] ?? -1);
    playTurn(table);
    table.host({ type: "stopRound", round: roundOn(table).id });
    table.host({ type: "startRound" });
    const { id } = roundOn(table);
    const pass = () => table.host({ type: "miss", stage: id, person: nowPlaying(table) ?? "" });
    table.host({ type: "passTurn", ask: askOn(table).id });
    table.host({ type: "passTurn", ask: askOn(table).id });
    expect(pass()).toBeNull();
    expect(pass()).toBeNull();
    expect(roundOn(table)).toMatchObject({ id, isOver: true });
    expect(table.view(HOST).lapEnd).toMatchObject({ segment: "balloons", hasPoints: true });
  });

  it("goes on by turns when others have come with their phones in between", () => {
    const table = passAround("balloons");
    playTurn(table);
    table.host({ type: "stopRound", round: roundOn(table).id });
    table.join("أ", "ب");
    openRound(table, "balloons");
    expect(playOut(table)).toHaveLength(4);
    openRound(table, "balloons");
    expect(balloonsOn(table).player).toBeNull();
  });
});
