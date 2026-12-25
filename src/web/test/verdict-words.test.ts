import { describe, expect, it } from "vitest";

import { choiceOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { isHuntView } from "#web/stage/hunt/hunt-view.ts";
import { verdictWords } from "#web/stage/verdict-words.ts";

const wordsOn = (table: Table, device: string) => {
  const { stage, people, me } = table.view(device);
  if (stage?.kind !== "round") throw new Error("no question on stage");
  if (isHuntView(stage.ask) || stage.ask.kind === "globe" || stage.ask.kind === "sure")
    throw new Error("this one ends in its own words");
  return verdictWords(stage.ask, { people, me, segment: stage.segment, isSolo: false });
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

  it("speak only of the phones when someone has none, because the host may still give them the points", () => {
    const table = setTable();
    table.join("نورة", "سعد");
    table.host({ type: "seat", name: "جدي" });
    missedBy(table);
    const grandpa = table.game.people.find(({ name }) => name === "جدي")?.id ?? "";
    table.host({ type: "award", person: grandpa });
    expect(table.points()).toContain(10);
    expect(wordsOn(table, "سعد").detail).toBe("ما أحد جابها صح من جواله");
  });
});
