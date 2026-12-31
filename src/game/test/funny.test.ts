import { describe, expect, it } from "vitest";

import { CHOOSE_SECONDS, SETTLE_MS, WRITE_SECONDS } from "#game/index.ts";
import { funnyOn, phoneOf } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const idOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.id ?? "";

const begin = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "funny" });
  const refusal = table.host({ type: "startRound" });
  return { table, refusal };
};

const write = (table: Table, name: string, text: string) => {
  const { id: game, no } = funnyOn(table);
  const person = idOf(table, name);
  return table.act(phoneOf(table, person), { type: "writeEnding", game, no, person, text });
};

const push = (table: Table) => {
  const { id: game, step, no } = funnyOn(table);
  return table.host({ type: "push", game, step: `${step}${no}` });
};

const endingOf = (table: Table, text: string) => funnyOn(table).answers.find(one => one.text === text)?.id ?? "";

const choose = (table: Table, name: string, text: string) => {
  const person = idOf(table, name);
  const answer = endingOf(table, text);
  return table.act(phoneOf(table, person), { type: "pickAnswer", game: funnyOn(table).id, person, answer });
};

const lean = (table: Table, name: string, text: string) => {
  const person = idOf(table, name);
  const choice = endingOf(table, text);
  return table.act(phoneOf(table, person), { type: "lean", game: funnyOn(table).id, person, choice });
};

const written = () => {
  const { table } = begin("أ", "ب", "ج");
  write(table, "أ", "نعال");
  write(table, "ب", "بعير");
  write(table, "ج", "كبسة");
  return table;
};

describe("«ضحّكنا!»", () => {
  it("needs three people", () => {
    expect(begin("أ", "ب").refusal).toBe("needsThreePlayers");
  });

  it("refuses rude words and somebody else's phone", () => {
    const { table } = begin("أ", "ب", "ج");
    const { id: game, no } = funnyOn(table);
    for (const text of ["زق", "عير", "بزق"]) expect(write(table, "أ", text)).toBe("notNice");
    expect(write(table, "أ", "بعير")).toBeNull();
    expect(table.act("أ", { type: "writeEnding", game, no, person: idOf(table, "ب"), text: "شي" })).toBe("notYourTurn");
  });

  it("lets a host read the endings first, without telling who wrote them", () => {
    const table = written();
    expect(funnyOn(table).step).toBe("checking");
    expect(table.view("host-phone").stage).toMatchObject({ answers: { length: 3 }, found: [], own: {} });
    expect(table.view("أ").stage).toMatchObject({ answers: [] });
    push(table);
    for (const device of ["أ", "host-phone", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({ answers: { length: 3 }, found: [] });
      expect(JSON.stringify(table.view(device).stage)).not.toContain("authors");
    }
    expect(table.view("أ").stage).toMatchObject({ own: { [idOf(table, "أ")]: endingOf(table, "نعال") } });
  });

  it("pays for every laugh, and nobody laughs at their own", () => {
    const table = written();
    push(table);
    expect(choose(table, "أ", "نعال")).toBe("ownAnswer");
    choose(table, "أ", "بعير");
    choose(table, "ب", "نعال");
    expect(choose(table, "ب", "كبسة")).toBe("alreadyAnswered");
    choose(table, "ج", "بعير");
    expect(funnyOn(table).step).toBe("shown");
    expect(table.points()).toEqual([3, 6, 0]);
  });

  it("counts what somebody chose without the button, whoever ends the choosing", () => {
    const end = { host: push, clock: (table: Table) => table.wait(CHOOSE_SECONDS * 1000 + SETTLE_MS) };
    for (const close of [end.host, end.clock]) {
      const table = written();
      push(table);
      expect(lean(table, "أ", "نعال")).toBe("ownAnswer");
      lean(table, "أ", "بعير");
      expect(lean(table, "أ", "كبسة")).toBeNull();
      choose(table, "ب", "نعال");
      expect(lean(table, "ب", "كبسة")).toBe("alreadyAnswered");
      expect(table.view("host-phone").stage).toMatchObject({ step: "choosing", voted: [idOf(table, "ب")] });
      expect(JSON.stringify(table.view("host-phone").stage)).not.toContain("leans");
      close(table);
      expect(funnyOn(table)).toMatchObject({ step: "shown", leans: {} });
      expect(table.points()).toEqual([3, 0, 3]);
    }
  });

  it("puts two of the same up once, and pays both", () => {
    const { table } = begin("أ", "ب", "ج");
    write(table, "أ", "البعير");
    write(table, "ب", "بعير");
    write(table, "ج", "كبسة");
    push(table);
    expect(funnyOn(table).answers).toHaveLength(2);
    choose(table, "ج", funnyOn(table).answers.find(({ authors }) => authors.length === 2)?.text ?? "");
    choose(table, "أ", "كبسة");
    choose(table, "ب", "كبسة");
    expect(table.points()).toEqual([3, 3, 6]);
  });

  it("leaves out what the host took away, and has no vote over a single ending", () => {
    const table = written();
    const { id: game } = funnyOn(table);
    for (const text of ["نعال", "بعير"]) table.host({ type: "dropAnswer", game, answer: endingOf(table, text) });
    push(table);
    expect(funnyOn(table)).toMatchObject({ step: "shown", answers: [{ text: "كبسة" }] });
    expect(table.points()).toEqual([0, 0, 0]);
  });

  it("goes on by itself when some write or choose nothing, and ends after three", () => {
    const { table } = begin("أ", "ب", "ج");
    for (const no of [1, 2, 3]) {
      expect(funnyOn(table)).toMatchObject({ step: "writing", no });
      write(table, "أ", "نعال");
      write(table, "ب", "بعير");
      table.wait(WRITE_SECONDS * 1000 + SETTLE_MS);
      expect(funnyOn(table).step).toBe("checking");
      push(table);
      table.wait(CHOOSE_SECONDS * 1000 + SETTLE_MS);
      expect(funnyOn(table).step).toBe("shown");
      push(table);
    }
    expect(funnyOn(table).step).toBe("over");
  });
});
