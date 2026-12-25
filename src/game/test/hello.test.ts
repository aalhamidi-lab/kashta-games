import { describe, expect, it } from "vitest";

import { setTable, turnOn, type Table } from "#game/test/table.ts";

const LAP_SECONDS = 20;

const nameOf = (table: Table, id: string) => table.game.people.find(person => person.id === id)?.name ?? "nobody";
const speakerOn = (table: Table) => nameOf(table, turnOn(table).speaker);

const draw = (table: Table) => table.host({ type: "draw", after: table.game.stage?.id ?? null });

const introduce = (table: Table) => {
  draw(table);
  const { id } = turnOn(table);
  table.host({ type: "begin", turn: id });
  table.host({ type: "finish", turn: id });
  return speakerOn(table);
};

const leftOn = (table: Table) => {
  const { stage } = table.view("screen");
  return stage?.kind === "turn" ? stage.left : null;
};

const start = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "hello" });
  return table;
};

describe("«حيّ من جانا»", () => {
  it("gives twenty seconds whatever the time to talk is, and ends without a rating or points", () => {
    const table = start("أ", "ب");
    table.host({ type: "settings", patch: { talkSeconds: 90 } });
    draw(table);
    table.act(speakerOn(table), { type: "begin", turn: turnOn(table).id });
    expect(turnOn(table).endsAt).toBe(table.now + LAP_SECONDS * 1000);
    table.wait(LAP_SECONDS * 1000);
    expect(turnOn(table)).toMatchObject({ phase: "done", average: null });
    expect(table.points()).toEqual([0, 0]);
  });

  it("lets whoever is up change their card once, and nobody else but the host", () => {
    const table = start("أ", "ب");
    draw(table);
    const { id: turn, topic } = turnOn(table);
    const speaker = speakerOn(table);
    const other = speaker === "أ" ? "ب" : "أ";
    expect(table.act(other, { type: "changeTopic", turn })).toBe("notYourTurn");
    expect(table.act(speaker, { type: "changeTopic", turn })).toBeNull();
    expect(turnOn(table).topic).not.toEqual(topic);
    expect(table.act(speaker, { type: "changeTopic", turn })).toBe("movedOn");
    expect(table.host({ type: "changeTopic", turn })).toBe("movedOn");
  });

  it("leaves the topic of the other decks to the host", () => {
    const table = start("أ", "ب");
    table.host({ type: "segment", segment: "story" });
    draw(table);
    expect(table.act(speakerOn(table), { type: "changeTopic", turn: turnOn(table).id })).toBe("notHost");
  });

  it("leaves a newcomer no more than one turn behind, also when they come while a second lap starts", () => {
    const table = start("أ", "ب");
    introduce(table);
    introduce(table);
    draw(table);
    table.join("ج");
    table.host({ type: "begin", turn: turnOn(table).id });
    const had = table.game.people.map(({ parts }) => parts.hello);
    expect(Math.max(...had) - Math.min(...had)).toBe(1);
  });

  it("is over after one lap, and still has a turn for whoever comes after it", () => {
    const table = start("أ", "ب", "ج");
    const first = [introduce(table), introduce(table), introduce(table)];
    expect(first.sort()).toEqual(["أ", "ب", "ج"]);
    expect(leftOn(table)).toBe(0);
    table.join("د");
    expect(leftOn(table)).toBe(1);
    expect(introduce(table)).toBe("د");
    expect(leftOn(table)).toBe(0);
    table.act("أ", { type: "leave" });
    table.act("أ", { type: "join", name: "أ", isReturning: true });
    expect(leftOn(table), "whoever comes back has said it already").toBe(0);
  });
});
