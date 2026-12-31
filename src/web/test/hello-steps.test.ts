import { describe, expect, it } from "vitest";

import { setTable, turnOn, type Table } from "#game/test/table.ts";
import { stepsFor } from "#web/host/steps.ts";

const stepsOn = (table: Table) => {
  const { main, others = [] } = stepsFor(table.view("screen"), true);
  return { main: main?.label ?? null, others: others.map(({ label }) => label) };
};

describe("the host's bar where everyone speaks once", () => {
  it("offers one other card, and nobody after the last one", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "hello" });
    expect(stepsOn(table).main).toBe("اسحب");
    table.host({ type: "draw", after: null });
    const { id: first } = turnOn(table);
    expect(stepsOn(table)).toEqual({ main: "ابدأ", others: ["غيّر البطاقة", "غيّر المتكلم"] });
    table.host({ type: "changeTopic", turn: first });
    expect(stepsOn(table).others).toEqual(["غيّر المتكلم"]);

    table.host({ type: "begin", turn: first });
    table.host({ type: "finish", turn: first });
    expect(stepsOn(table).main).toBe("اللي بعده");
    table.host({ type: "draw", after: first });
    const { id: last } = turnOn(table);
    expect(stepsOn(table).others, "the first one is not called again").toEqual(["غيّر البطاقة", "خلّصنا"]);
    table.host({ type: "begin", turn: last });
    table.host({ type: "finish", turn: last });
    expect(stepsOn(table)).toEqual({ main: null, others: [] });
  });

  it.each(["hello", "kind"] as const)("ends a lap of %s whose last one is not here, and keeps their turn", deck => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: deck });
    table.host({ type: "draw", after: null });
    const { id: first, speaker } = turnOn(table);
    table.host({ type: "begin", turn: first });
    table.host({ type: "finish", turn: first });
    table.host({ type: "draw", after: first });
    const last = turnOn(table).speaker;
    const done = stepsFor(table.view("screen"), true).others?.find(({ label }) => label === "خلّصنا");
    if (done === undefined) throw new Error("no way to end it");
    expect(table.host(done.command)).toBeNull();
    expect(table.game).toMatchObject({ segment: deck, stage: null });
    table.host({ type: "draw", after: null });
    expect(turnOn(table).speaker).toBe(last);
    expect(last).not.toBe(speaker);
    const { id } = turnOn(table);
    table.host({ type: "begin", turn: id });
    table.host({ type: "finish", turn: id });
    expect(stepsOn(table), "everyone has had their turn").toEqual({ main: null, others: [] });
  });

  it("cannot pass over the last one while their phone is open, and says when it is closed", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "story" });
    table.host({ type: "draw", after: null });
    const { id } = turnOn(table);
    table.host({ type: "begin", turn: id });
    table.host({ type: "finish", turn: id });
    for (const name of ["أ", "ب"]) table.act(name, { type: "rate", turn: id, value: 5 });
    table.host({ type: "draw", after: id });
    const { id: last, speaker } = turnOn(table);
    expect(stepsOn(table).others).toEqual(["غيّر الموضوع"]);
    const gone = table.game.people.find(({ id: one }) => one === speaker)?.device ?? "";
    table.drop(gone);
    expect(stepsOn(table).others).toEqual(["غيّر الموضوع", "مو موجود", "غيّر المتكلم"]);
    table.host({ type: "begin", turn: last });
    table.host({ type: "finish", turn: last });
    table.present.add(gone);
    for (const name of ["أ", "ب"]) table.act(name, { type: "rate", turn: last, value: 5 });
    table.settle();
    const [again, ...rest] = stepsFor(table.view("screen"), true).others ?? [];
    expect(stepsOn(table).main, "everyone has spoken, and the big button opens no lap").toBeNull();
    expect(again).toMatchObject({ label: "لفّة ثانية", isAsked: true, question: "لفّة جديدة للكل؟" });
    expect(rest).toEqual([]);
  });
});
