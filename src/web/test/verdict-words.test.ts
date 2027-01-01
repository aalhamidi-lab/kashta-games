import { describe, expect, it } from "vitest";

import { choiceOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { verdictWords } from "#web/stage/verdict-words.ts";

const wordsOn = (table: Table, device: string) => {
  const { stage, people, me, isOnePhone } = table.view(device);
  if (stage?.kind !== "round") throw new Error("no question on stage");
  const { kind } = stage.ask;
  if (kind !== "choice" && kind !== "word" && kind !== "line") throw new Error("this one ends in its own words");
  return verdictWords(stage.ask, { people, me, segment: stage.segment, isOnePhone });
};

const missedBy = (table: Table) => {
  openRound(table, "quiz");
  const { id, wrong } = choiceOn(table);
  table.act("نورة", { type: "answer", ask: id, option: wrong, at: table.now });
  table.host({ type: "reveal", ask: id });
  return table;
};

describe("the words after a question that nobody got right", () => {
  it("speak of everyone when they all have phones", () => {
    const table = setTable();
    table.join("نورة", "سعد");
    expect(wordsOn(missedBy(table), "نورة")).toMatchObject({ title: "ما صابت", detail: "ما أحد جابها صح" });
  });

  it("ask who knew it around one phone, until the host has given the points", () => {
    const table = setTable();
    table.join("نورة");
    table.seat("سعد", "جدي");
    openRound(table, "quiz");
    table.host({ type: "reveal", ask: choiceOn(table).id });
    table.wait(1000);
    expect(wordsOn(table, "نورة").detail).toBe("مين جابها صح؟");
    const grandpa = table.game.people.find(({ name }) => name === "جدي")?.id ?? "";
    table.host({ type: "award", person: grandpa, ask: choiceOn(table).id });
    expect(wordsOn(table, "نورة").detail).toBe("اللي جابها صح: جدي");
  });
});
