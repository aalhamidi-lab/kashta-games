import { describe, expect, it } from "vitest";

import { nextWake, SETTLE_MS, WRITE_SECONDS, wordsInWaiting, type Game } from "#game/index.ts";
import { bluffOn, phoneOf } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const idOf = ({ game }: Table, name: string) => game.people.find(person => person.name === name)?.id ?? "";

const begin = () => {
  const table = setTable();
  table.join("أ", "ب", "ج");
  table.compared = null;
  table.host({ type: "segment", segment: "bluff" });
  table.host({ type: "startRound" });
  return table;
};

const writeOne = (table: Table, name: string, text: string) => {
  const { id: game, no } = bluffOn(table);
  const person = idOf(table, name);
  return table.act(phoneOf(table, person), { type: "writeLie", game, no, person, text });
};

const write = (table: Table, ...texts: [name: string, text: string][]) => {
  for (const [name, text] of texts) expect(writeOne(table, name, text)).toBeNull();
};

const waitingIn = (table: Table, game: Game = table.game) => wordsInWaiting(game, table.context());
const textsOn = (table: Table) => bluffOn(table).answers.map(({ text }) => text);

describe("answers that something cleverer than our rules compares", () => {
  it("waits for it once everyone has written, and then puts the same idea up once", () => {
    const table = begin();
    write(table, ["أ", "غترة"], ["ب", "شماغ"]);
    expect(waitingIn(table)).toBeNull();
    write(table, ["ج", "خيمة"]);
    expect(bluffOn(table).step).toBe("writing");
    expect(waitingIn(table)).toEqual(expect.arrayContaining(["غترة", "شماغ", "خيمة"]));

    table.compared = [["غترة", "شماغ"]];
    table.settle();
    const { step, answers } = bluffOn(table);
    expect(step).toBe("checking");
    expect(answers.find(({ text }) => text === "غترة")?.authors).toEqual([idOf(table, "أ"), idOf(table, "ب")]);
    expect(textsOn(table)).not.toContain("شماغ");
    expect(waitingIn(table)).toBeNull();
  });

  it("keeps away an answer of our own that says what somebody wrote", () => {
    const table = begin();
    const [decoy = ""] = bluffOn(table).question.decoys;
    write(table, ["أ", "غترة"], ["ب", "خيمة"], ["ج", "دلة"]);
    table.compared = [["غترة", decoy]];
    table.settle();
    expect(textsOn(table)).toContain("غترة");
    expect(textsOn(table)).not.toContain(decoy);
  });

  it("lets nobody but our own rules compare numbers", () => {
    const table = begin();
    write(table, ["أ", "ثلاث ليالي"], ["ب", "٧ ليالي"], ["ج", "خيمة"]);
    table.compared = [["ثلاث ليالي", "٧ ليالي"]];
    table.settle();
    expect(textsOn(table)).toEqual(expect.arrayContaining(["ثلاث ليالي", "٧ ليالي"]));
  });

  it("remembers that the host ended the writing, and that the time was up", () => {
    for (const end of ["host", "clock"]) {
      const table = begin();
      write(table, ["أ", "غترة"]);
      const { id: game, no } = bluffOn(table);
      if (end === "host") expect(table.host({ type: "push", game, step: `writing${no}` })).toBeNull();
      else table.sleep(WRITE_SECONDS * 1000 + SETTLE_MS);
      expect(bluffOn(table).step).toBe("writing");
      expect(waitingIn(table)).toContain("غترة");
      // why: it would stand there without having been compared.
      expect(writeOne(table, "ب", "شماغ")).toBe("late");
      table.compared = [];
      table.settle();
      expect(bluffOn(table).step).toBe("checking");
      expect(textsOn(table)).toContain("غترة");
      expect(textsOn(table)).not.toContain("شماغ");
    }
  });

  it("waits for nothing when nobody wrote", () => {
    const table = begin();
    table.sleep(WRITE_SECONDS * 1000 + SETTLE_MS);
    expect(bluffOn(table).step).toBe("checking");
    expect(nextWake(table.game)).toBeNull();
  });
});
