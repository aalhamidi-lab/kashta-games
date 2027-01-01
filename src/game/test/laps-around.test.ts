import { describe, expect, it } from "vitest";

import { HUNTS_PER_ROUND, type RoundKind } from "#game/index.ts";
import { balloonsOn, hit, huntOver, targetsOf } from "#game/test/hunt.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";

const roundOn = (table: Table) => {
  const { stage } = table.game;
  if (stage?.kind !== "round") throw new Error("no round is on");
  return stage;
};

const isPlaying = ({ game: { stage } }: Table) => stage?.kind === "round" && !stage.isOver;

const goOn = (table: Table) => table.host({ type: "next", ask: askOn(table).id });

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

describe("a round where everyone has a phone", () => {
  it("has nobody's turn in it, and gets faster", () => {
    const table = setTable({ settings: { level: null } });
    table.join("أ", "ب");
    openRound(table, "balloons");
    const flights: number[] = [];
    expect(playOut(table, () => flights.push(balloonsOn(table).lasts))).toEqual([null, null, null]);
    expect(new Set(flights).size).toBe(HUNTS_PER_ROUND);
    expect(table.game.laps).toEqual({});
  });
});

describe("a lap on the one phone there is", () => {
  const SEGMENTS = ["balloons", "whack", "globe", "sure", "search"] as const;
  const GUESTS = ["سعد", "نورة", "خالد"];

  const passAround = (segment: RoundKind) => {
    const table = setTable();
    table.present.clear();
    table.seat(...GUESTS);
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

  it("goes on by turns on their own phones when the table goes back to them in between", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    table.host({ type: "way", isOnePhone: true });
    openRound(table, "balloons");
    const first = nowPlaying(table);
    playTurn(table);
    table.host({ type: "stopRound", round: roundOn(table).id });
    table.host({ type: "way", isOnePhone: false });
    openRound(table, "balloons");
    const phone = table.game.people.find(({ id }) => id === nowPlaying(table))?.device ?? "";
    expect(hit(table, HOST, targetsOf(table, true)[0] ?? -1)).toBe("notYourTurn");
    expect(hit(table, phone, targetsOf(table, true)[0] ?? -1)).toBeNull();
    const rest = playOut(table);
    expect(rest).toHaveLength(2);
    expect(rest).not.toContain(first);
    openRound(table, "balloons");
    expect(balloonsOn(table).player).toBeNull();
  });
});
