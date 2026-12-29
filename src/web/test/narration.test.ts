import { describe, expect, it } from "vitest";

import { SEGMENTS } from "#game/index.ts";
import { bluffOn, bombOn } from "#game/test/party.ts";
import { askOn, choiceOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { lineBetween, sceneOf } from "#web/sound/narration.ts";
import { SCRIPT } from "#web/sound/narrator-script.ts";

const PEOPLE = ["أ", "ب", "ج"];

const crowd = (category = "جغرافيا") => {
  const table = setTable({ settings: { categories: [category] } });
  table.join(...PEOPLE);
  return table;
};

const saidBy = (table: Table, happen: () => void) => {
  const before = table.view("أ");
  happen();
  return lineBetween(before, table.view("أ"))?.moment ?? null;
};

const answerAll = (table: Table, isRight: boolean) => {
  const { id, right, options } = choiceOn(table);
  const option = isRight ? right : (right + 1) % options.length;
  for (const person of PEOPLE) table.act(person, { type: "answer", ask: id, option, at: table.now });
  if (!askOn(table).isRevealed) table.host({ type: "reveal", ask: id });
  table.wait(3000);
};

describe("the narrator", () => {
  it("has short words of his own for every segment, and none for verses and prophets", () => {
    const silent = SEGMENTS.filter(segment => segment !== "idle" && !(segment in SCRIPT));
    expect(new Set(silent)).toEqual(new Set(["prophet", "verse"]));
    const long = Object.values(SCRIPT)
      .flat()
      .filter(line => line.length > 50 || line.length === 0);
    expect(long).toEqual([]);
  });

  it("greets the first guest and says which segment has come, but says nothing beside a verse", () => {
    const table = setTable();
    table.join("أ");
    expect(saidBy(table, () => table.join("ب"))).toBe("welcome");
    expect(saidBy(table, () => table.join("ج"))).toBeNull();
    expect(saidBy(table, () => table.host({ type: "segment", segment: "bomb" }))).toBe("bomb");
    expect(saidBy(table, () => table.host({ type: "segment", segment: "verse" }))).toBeNull();
    expect(saidBy(table, () => table.host({ type: "startRound" }))).toBeNull();
    const stop = () => table.host({ type: "stopRound", round: table.game.stage?.id ?? "" });
    expect(saidBy(table, stop)).toBeNull();
  });

  it("cheers when everyone is right, feels for them when nobody is, and closes the round", () => {
    const table = crowd();
    openRound(table, "quiz");
    expect(saidBy(table, () => answerAll(table, true))).toBe("allRight");
    table.host({ type: "next", ask: askOn(table).id });
    table.wait(5000);
    expect(saidBy(table, () => answerAll(table, false))).toBe("noneRight");
    const stop = () => table.host({ type: "stopRound", round: table.game.stage?.id ?? "" });
    expect(saidBy(table, stop)).toBe("over");
  });

  it("keeps silent beside a question from the Quran, though everyone is right", () => {
    const table = crowd("القرآن الكريم");
    openRound(table, "quiz");
    expect(saidBy(table, () => answerAll(table, true))).toBeNull();
  });

  it("speaks when the bomb goes off and when the lies come out, and drops a line that came too late", () => {
    const table = crowd();
    table.host({ type: "segment", segment: "bomb" });
    table.host({ type: "startRound" });
    table.host({ type: "push", game: bombOn(table).id, step: "ready1" });
    const burning = sceneOf(table.view("أ"));
    expect(saidBy(table, () => table.wait(60_000))).toBe("boom");
    expect(sceneOf(table.view("أ"))).not.toBe(burning);

    table.host({ type: "segment", segment: "bluff" });
    table.host({ type: "startRound" });
    const push = () => {
      const { id, step, no } = bluffOn(table);
      table.host({ type: "push", game: id, step: `${step}${no}` });
    };
    expect(saidBy(table, push), "the host alone sees what they wrote").toBeNull();
    expect(saidBy(table, push)).toBeNull();
    expect(saidBy(table, push)).toBe("shown");
  });
});
