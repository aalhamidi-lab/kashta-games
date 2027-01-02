import { describe, expect, it } from "vitest";

import { keyFor, viewFor } from "#game/index.ts";
import { cookPicks, dishOn, lettersLeft } from "#game/test/dish.ts";
import { balloonsOn, hit, targetsOf } from "#game/test/hunt.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";

const seenBy = (table: Table, device: string) => JSON.stringify(table.view(device));

const hiddenLetters = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "word") throw new Error("no word on stage");
  return ask.order.length - ask.shown;
};

describe("what a phone receives before the answer is out", () => {
  it.each(["quiz", "verse", "fast"] as const)("never says which option is right in %s", segment => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, segment);
    for (const device of ["host-phone", "أ", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({
        ask: { right: null, reference: "", counts: null, isMineRight: null, isRevealed: false },
      });
      expect(seenBy(table, device)).not.toMatch(/"picks"|"answer"/);
    }
  });

  it("does not tell a quiz player they were right until everyone knows", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "quiz");
    table.act("أ", { type: "answer", ask: askOn(table).id, option: 2, at: table.now });
    expect(table.view("أ").stage).toMatchObject({ ask: { mine: 2, isMineRight: null } });
    expect(table.view("ب").stage).toMatchObject({ ask: { mine: null } });
  });

  it("sends only the letters that are out", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "word");
    const ask = askOn(table);
    const word = ask.kind === "word" ? ask.word : "";
    for (const _ of [1, 2, 3]) {
      const { stage } = table.view("أ");
      const cells = stage?.kind === "round" && stage.ask.kind === "word" ? stage.ask.cells : [];
      expect(cells.filter(cell => cell === null)).toHaveLength(hiddenLetters(table));
      expect(seenBy(table, "أ")).not.toContain(word);
      expect(seenBy(table, "أ")).not.toMatch(/"order"|"solved"|"tries"/);
      table.wait(6000);
    }
  });

  it("sends only the letters of a dish that someone found", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "dish");
    const { word } = dishOn(table);
    for (const isRight of [false, true, true]) {
      cookPicks(table, isRight);
      const { stage } = table.view("أ");
      const cells = stage?.kind === "round" && stage.ask.kind === "dish" ? stage.ask.cells : [];
      const hidden = new Set(lettersLeft(table, true));
      expect(cells.map(cell => cell === null)).toEqual(Array.from(word, one => hidden.has(keyFor(one) ?? "")));
      for (const device of ["host-phone", "أ", "stranger"]) expect(seenBy(table, device)).not.toContain(word);
    }
  });

  it("does not send the line in its right order", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "line");
    const ask = askOn(table);
    const halves = ask.kind === "line" ? ask.halves : ["", ""];
    expect(seenBy(table, "أ")).not.toContain(halves[0]);
    expect(seenBy(table, "أ")).not.toContain(halves[1]);
  });

  it("never says which balloon is right, nor which one someone else popped", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "balloons");
    const ask = askOn(table);
    const { targets } = balloonsOn(table);
    const right = targets.findIndex(({ isRight }) => isRight);
    table.wait((targets[right]?.after ?? 0) + 500);
    table.act("أ", { type: "hit", ask: ask.id, target: right, at: table.now });
    const mine = [{ target: right, isRight: true }];
    expect(table.view("أ").stage).toMatchObject({ ask: { right: null, mine, points: 2, scores: null } });
    for (const device of ["host-phone", "ب", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({ ask: { right: null, mine: [], points: 0 } });
      expect(seenBy(table, device)).not.toMatch(/"isRight"|"hits"/);
    }
  });

  it("never says who was hit, nor by whom, while the board is on", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "whack");
    const [target = -1] = targetsOf(table, true);
    hit(table, "أ", target);
    expect(table.view("أ").stage).toMatchObject({ ask: { mine: [{ target, isRight: true }], beaten: null } });
    for (const device of ["host-phone", "ب", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({ ask: { mine: [], points: 0, beaten: null } });
      expect(seenBy(table, device)).not.toMatch(/"isRight"|"hits"/);
    }
  });

  it("never says where the country is, nor where anybody pressed", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "globe");
    table.act("أ", { type: "locate", ask: askOn(table).id, country: "JP", at: table.now });
    expect(table.view("أ").stage).toMatchObject({ ask: { mine: "JP", isMineRight: null } });
    for (const device of ["host-phone", "ب", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({ ask: { right: null, mine: null, picks: [] } });
      expect(seenBy(table, device)).not.toMatch(/"country"|"JP"/);
    }
  });

  it("never lets a question out while people say how sure they are, nor tells who said what", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "sure");
    const ask = askOn(table);
    const { text, options } = ask.kind === "sure" ? ask : { text: "", options: [] };
    expect(table.act("أ", { type: "sure", ask: ask.id, points: 20, at: table.now })).toBeNull();
    expect(table.view("أ").stage).toMatchObject({ ask: { mySure: 20, sure: null } });
    for (const device of ["host-phone", "أ", "ب", "stranger"]) {
      const seen = seenBy(table, device);
      for (const secret of [text, ...options]) expect(seen).not.toContain(JSON.stringify(secret).slice(1, -1));
      expect(seen).not.toMatch(/"picks"/);
    }
    expect(table.view("ب").stage).toMatchObject({ ask: { mySure: null, sure: null, right: null } });
  });

  it("leaves the phones that play alone when someone else pops a balloon", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "balloons");
    table.wait(1500);
    const before = { player: seenBy(table, "ب"), screen: seenBy(table, "screen") };
    expect(table.act("أ", { type: "hit", ask: askOn(table).id, target: 0, at: table.now })).toBeNull();
    expect(seenBy(table, "ب")).toBe(before.player);
    expect(seenBy(table, "screen")).not.toBe(before.screen);
  });

  it("never sends a phone's secret id to anyone", () => {
    const table = setTable();
    table.join("secret-one", "secret-two");
    const people = table.game.people.map((person, place) => ({ ...person, name: `لاعب ${place}` }));
    const view = viewFor(
      { ...table.game, people },
      { device: "secret-one", isHost: false },
      {
        now: table.now,
        bank: table.bank,
        random: () => 0,
        newId: () => "",
        settled: { ask: "", devices: new Set<string>() },
        compared: [],
        present: table.present,
        connected: table.present,
        isHostAway: false,
      }
    );
    expect(JSON.stringify(view)).not.toMatch(/secret|host-phone/);
  });
});
