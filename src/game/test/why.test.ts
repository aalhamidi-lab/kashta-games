import { describe, expect, it } from "vitest";

import { REVEAL_MS, TRAVEL_MS } from "#game/index.ts";
import { askOn, openRound, setTable, turnOn, type Table } from "#game/test/table.ts";

const PEOPLE = ["أ", "ب", "ج"];

const nameOf = (table: Table, id: string) => table.game.people.find(person => person.id === id)?.name ?? "";

const vote = (table: Table, names: string[], option = 1) => {
  for (const name of names) table.act(name, { type: "answer", ask: askOn(table).id, option, at: table.now });
};

const toWhy = (table: Table) => {
  table.host({ type: "reveal", ask: askOn(table).id });
  table.wait(TRAVEL_MS + REVEAL_MS);
  return turnOn(table);
};

const pollFor = (names: string[]) => {
  const table = setTable();
  table.join(...names);
  openRound(table, "poll");
  return table;
};

const rateAll = (table: Table, value: number) => {
  const { id, speaker } = turnOn(table);
  table.host({ type: "begin", turn: id });
  table.host({ type: "finish", turn: id });
  for (const { id: person, name } of table.game.people) {
    if (person !== speaker) table.act(name, { type: "rate", turn: id, value });
  }
  table.settle();
};

const goOn = (table: Table) => {
  const { round } = turnOn(table);
  const refusal = table.host({ type: "next", ask: round?.ask.id ?? "" });
  if (table.game.stage?.kind === "round" && !table.game.stage.isOver) table.wait(askOn(table).opensAt - table.now);
  return refusal;
};

describe("saying why", () => {
  it("comes by itself once everyone has seen the votes, and shows what was chosen", () => {
    const table = pollFor(PEOPLE);
    vote(table, PEOPLE);
    const { options, isRevealed, text } = askOn(table) as { options: string[]; isRevealed: boolean; text: string };
    expect(isRevealed).toBe(true);
    const { stage } = table.view("أ");
    expect(stage?.kind === "round" && stage.ask.kind === "choice" ? stage.ask.counts?.[1] : null).toBe(3);
    expect(table.points()).toEqual([0, 0, 0]);
    table.wait(REVEAL_MS);
    expect(turnOn(table)).toMatchObject({ phase: "ready", topic: { kind: "why", text, choice: options[1] } });
  });

  it("says so when whoever is called has chosen nothing", () => {
    const table = pollFor(PEOPLE);
    expect(toWhy(table).topic).toMatchObject({ kind: "why", choice: null });
  });

  it("begins with those who chose something, and still calls whoever did not", () => {
    const table = pollFor(PEOPLE);
    const called = PEOPLE.map(() => {
      vote(table, ["أ", "ج"]);
      const { speaker, topic } = toWhy(table);
      rateAll(table, 6);
      goOn(table);
      return [nameOf(table, speaker), topic.kind === "why" && topic.choice !== null];
    });
    expect(called[2]).toEqual(["ب", false]);
    expect(called.slice(0, 2).every(([, hasChosen]) => hasChosen)).toBe(true);
  });

  it("calls people without a phone as early as anyone, for they never choose on a phone", () => {
    const firsts = new Set<string>();
    for (let seed = 1; seed <= 40; seed += 1) {
      const table = setTable({ seed });
      table.join("أ", "ب");
      table.host({ type: "seat", name: "جدتي" });
      openRound(table, "poll");
      vote(table, ["أ", "ب"]);
      firsts.add(nameOf(table, toWhy(table).speaker));
    }
    expect([...firsts]).toContain("جدتي");
  });

  it("calls everyone once, pays the mark in the middle, and ends with the lap", () => {
    const table = pollFor(PEOPLE);
    const called = PEOPLE.map(() => {
      const { speaker } = toWhy(table);
      rateAll(table, 8);
      expect(turnOn(table).score).toBe(8);
      expect(goOn(table)).toBeNull();
      return nameOf(table, speaker);
    });
    expect([...called].sort((a, b) => a.localeCompare(b))).toEqual(PEOPLE);
    expect(table.points()).toEqual([8, 8, 8]);
    const { stage } = table.game;
    expect(stage).toMatchObject({ kind: "round", isOver: true, no: 3, total: 3 });
    expect(stage?.kind === "round" ? Object.values(stage.gains) : []).toEqual([8, 8, 8]);
  });

  it("goes on in the next round with those who were not called", () => {
    const table = pollFor(PEOPLE);
    const { speaker, round } = toWhy(table);
    rateAll(table, 5);
    expect(table.host({ type: "stopRound", round: round?.id ?? "" })).toBeNull();
    expect(table.game.stage).toMatchObject({ kind: "round", isOver: true });
    table.host({ type: "startRound" });
    expect(table.game.stage).toMatchObject({ total: 2 });
    table.wait(askOn(table).opensAt - table.now);
    expect(toWhy(table).speaker).not.toBe(speaker);
  });

  it("keeps the turn of whoever stepped out for the end of the lap, and ends without them once their phone is closed", () => {
    const table = pollFor(["أ", "ب"]);
    const { id, speaker } = toWhy(table);
    table.host({ type: "draw", after: id });
    expect(turnOn(table).speaker).not.toBe(speaker);
    rateAll(table, 5);
    goOn(table);
    const last = toWhy(table);
    expect(last.speaker).toBe(speaker);
    table.host({ type: "draw", after: last.id });
    table.wait(askOn(table).opensAt - table.now);
    const again = toWhy(table);
    expect(again.speaker, "about the next question").toBe(speaker);
    table.drop(table.game.people.find(({ id: one }) => one === speaker)?.device ?? "");
    table.host({ type: "miss", stage: again.id, person: speaker });
    expect(table.game.stage).toMatchObject({ kind: "round", isOver: true });
  });

  it("calls someone else when the one who was called leaves", () => {
    const table = pollFor(PEOPLE);
    const { speaker } = toWhy(table);
    table.host({ type: "unseat", person: speaker });
    table.settle();
    expect(turnOn(table).speaker).not.toBe(speaker);
  });

  it("does not go on before the rating is done, and tells no phone who comes next", () => {
    const table = pollFor(PEOPLE);
    expect(JSON.stringify(table.view("أ").stage)).not.toContain('"poll":');
    const { id } = toWhy(table);
    expect(goOn(table)).toBe("movedOn");
    table.host({ type: "begin", turn: id });
    expect(goOn(table)).toBe("movedOn");
    expect(table.view("أ").stage).not.toHaveProperty("round.queue");
  });

  it("lets the table agree on a rating when only one phone is here", () => {
    const table = setTable();
    for (const name of ["خالد", "نورة"]) table.host({ type: "seat", name });
    openRound(table, "poll");
    table.host({ type: "reveal", ask: askOn(table).id });
    table.wait(60_000);
    expect(table.host({ type: "next", ask: askOn(table).id })).toBeNull();
    const { id, speaker } = turnOn(table);
    table.host({ type: "begin", turn: id });
    table.host({ type: "finish", turn: id });
    table.host({ type: "judge", turn: id, value: 9 });
    expect(table.earned(speaker)).toBe(9);
  });

  it("goes straight to the next one for somebody alone", () => {
    const table = pollFor(["أ"]);
    vote(table, ["أ"]);
    const { id } = askOn(table);
    expect(table.untilNext()).toBe(false);
    table.host({ type: "next", ask: id });
    expect(askOn(table).id).not.toBe(id);
  });
});
