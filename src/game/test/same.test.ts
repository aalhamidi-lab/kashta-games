import { describe, expect, it } from "vitest";

import { SAMES_PER_ROUND } from "#game/index.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const say = (table: Table, device: string, isMe: boolean) =>
  table.act(device, { type: "same", ask: askOn(table).id, isMe, at: table.now });

const idOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.id ?? "";

const raise = (table: Table, name: string, isUp = true) =>
  table.host({ type: "raise", ask: askOn(table).id, person: idOf(table, name), isUp });

const goOn = (table: Table) => {
  const refusal = table.host({ type: "next", ask: askOn(table).id });
  const { stage } = table.game;
  if (stage?.kind === "round" && !stage.isOver) table.wait(askOn(table).opensAt - table.now);
  return refusal;
};

const seenBy = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "same") throw new Error("no sentence on stage");
  return stage.ask;
};

describe("«أنا بعد!»", () => {
  it("shows everyone each hand as it goes up, and closes when every phone has spoken", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "same");
    expect(say(table, "أ", true)).toBeNull();
    expect(seenBy(table, "ج")).toMatchObject({ alike: [idOf(table, "أ")], mine: null, isRevealed: false });
    expect(say(table, "ب", false)).toBeNull();
    expect(say(table, "ب", true)).toBe("alreadyAnswered");
    expect(say(table, "ج", true)).toBeNull();
    table.wait(1000);
    expect(seenBy(table, "ب")).toMatchObject({ mine: false, isRevealed: true, nextAt: null });
    expect(seenBy(table, "ب").alike).toEqual([idOf(table, "أ"), idOf(table, "ج")]);
    expect(table.points()).toEqual([0, 0, 0]);
  });

  it("lets the host raise and lower the hand of whoever has no phone, also after the phones are done", () => {
    const table = setTable();
    table.join("أ");
    table.host({ type: "seat", name: "جدتي" });
    openRound(table, "same");
    say(table, "أ", true);
    table.wait(1000);
    expect(seenBy(table, "أ").isRevealed).toBe(true);
    expect(raise(table, "جدتي")).toBeNull();
    expect(seenBy(table, "أ").alike).toHaveLength(2);
    expect(raise(table, "جدتي", false)).toBeNull();
    expect(seenBy(table, "أ").alike).toEqual([idOf(table, "أ")]);
    expect(raise(table, "أ"), "a phone speaks for itself").toBe("movedOn");
    expect(table.act("أ", { type: "raise", ask: askOn(table).id, person: idOf(table, "جدتي"), isUp: true })).toBe(
      "notHost"
    );
  });

  it("waits for nobody where only hands go up, and goes on with one press", () => {
    const table = setTable();
    for (const name of ["جدي", "جدتي"]) table.host({ type: "seat", name });
    openRound(table, "same");
    const first = askOn(table).id;
    table.wait(120_000);
    expect(askOn(table)).toMatchObject({ id: first, isRevealed: false });
    raise(table, "جدي");
    expect(goOn(table)).toBeNull();
    expect(askOn(table).id).not.toBe(first);
  });

  it("does not skip a sentence that phones are still answering", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "same");
    expect(table.host({ type: "next", ask: askOn(table).id })).toBe("movedOn");
    expect(table.host({ type: "reveal", ask: askOn(table).id })).toBeNull();
  });

  it("ends with the two who said it together most often", () => {
    const table = setTable();
    for (const name of ["أ", "ب", "ج"]) table.host({ type: "seat", name });
    openRound(table, "same");
    const hands = [["أ", "ب", "ج"], ["أ", "ج"], ["ج", "أ"], ["ب"], [], ["ب", "ج"], [], ["أ"]];
    expect(hands).toHaveLength(SAMES_PER_ROUND);
    const texts: string[] = [];
    for (const up of hands) {
      texts.push(seenBy(table, "screen").text);
      expect(seenBy(table, "screen").twins).toBeNull();
      for (const name of up) raise(table, name);
      expect(goOn(table)).toBeNull();
    }
    expect(table.game.stage).toMatchObject({ isOver: true, gains: {} });
    const { twins } = seenBy(table, "screen");
    expect(twins?.times).toBe(3);
    expect(twins?.groups.map(group => new Set(group))).toEqual([new Set([idOf(table, "أ"), idOf(table, "ج")])]);
    expect(twins?.shared, "what fewest others said").toEqual(texts.slice(1, 3));
    table.host({ type: "startRound" });
    expect(askOn(table)).toMatchObject({ before: [], said: {} });
  });

  it("prefers two who share what few others said, when several pairs said it equally often", () => {
    const table = setTable();
    for (const name of ["أ", "ب", "ج", "د"]) table.host({ type: "seat", name });
    openRound(table, "same");
    for (const up of [["أ", "ب", "ج"], ["ج", "أ", "د"], ["أ", "ب"], [], [], [], [], []]) {
      for (const name of up) raise(table, name);
      goOn(table);
    }
    const { twins } = seenBy(table, "screen");
    expect(twins).toMatchObject({ times: 2, groups: [[idOf(table, "أ"), idOf(table, "ب")].sort()] });
  });

  it("takes three who always agree for one group, and leaves out whoever agreed with nobody", () => {
    const table = setTable();
    for (const name of ["أ", "ب", "ج", "د", "هـ"]) table.host({ type: "seat", name });
    openRound(table, "same");
    const trio = ["أ", "ب", "ج"];
    for (const up of [trio, trio, ["د"], trio, ["هـ"], trio, trio, []]) {
      for (const name of up) raise(table, name);
      goOn(table);
    }
    const { twins } = seenBy(table, "screen");
    expect(twins?.times).toBe(5);
    expect(twins?.groups.map(group => new Set(group))).toEqual([new Set(trio.map(name => idOf(table, name)))]);
    expect(twins?.shared).toHaveLength(2);
  });

  it("keeps pairs apart when somebody agreed with two who did not agree with each other", () => {
    const table = setTable();
    for (const name of ["أ", "ب", "ج"]) table.host({ type: "seat", name });
    openRound(table, "same");
    for (const up of [["أ", "ب"], ["أ", "ب"], ["ب", "ج"], ["ب", "ج"], [], [], [], []]) {
      for (const name of up) raise(table, name);
      goOn(table);
    }
    const { twins } = seenBy(table, "screen");
    expect(twins?.groups.map(({ length }) => length)).toEqual([2, 2]);
    expect(twins?.shared).toEqual([]);
  });

  it("needs two, since nobody is alike alone", () => {
    const table = setTable();
    table.host({ type: "seat", name: "جدي" });
    table.host({ type: "segment", segment: "same" });
    expect(table.host({ type: "startRound" })).toBe("needsTwoPlayers");
  });

  it("shows no sentence twice before all of them were shown", () => {
    const table = setTable();
    for (const name of ["جدي", "جدتي"]) table.host({ type: "seat", name });
    const seen = new Set<string>();
    for (let round = 0; round < 8; round += 1) {
      openRound(table, "same");
      for (let place = 0; place < SAMES_PER_ROUND; place += 1) {
        seen.add(seenBy(table, "screen").text);
        goOn(table);
      }
    }
    expect(seen.size).toBe(Math.min(table.bank.habits.length, 8 * SAMES_PER_ROUND));
  });
});
