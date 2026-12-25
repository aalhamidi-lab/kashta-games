import { describe, expect, it } from "vitest";

import { tally, type Segment } from "#game/index.ts";
import { openRound, setTable, turnOn, type Table } from "#game/test/table.ts";

// what: plays, and looks at the table after each step as the server does.
const counterFor = (table: Table) => {
  const plays: Segment[] = [];
  let { game } = table;
  let counted: string | null = null;
  const look = () => {
    const seen = tally(counted, game, table.game);
    ({ game } = table);
    ({ counted } = seen);
    if (seen.segment !== null) plays.push(seen.segment);
  };
  const after = (step: () => unknown) => {
    step();
    look();
  };
  return { plays, after };
};

const choose = (table: Table, segment: Segment) => () => table.host({ type: "segment", segment });

describe("how often a segment was played", () => {
  it("counts a round once, at its first answer, however many questions it has", () => {
    const table = setTable({ settings: { quizCount: 3 } });
    table.join("أ", "ب");
    const { plays, after } = counterFor(table);
    after(choose(table, "quiz"));
    after(() => table.host({ type: "startRound" }));
    expect(plays).toEqual([]);
    for (let moments = 0; moments < 60; moments += 1) after(() => table.untilNext());
    expect(table.game.stage).toMatchObject({ isOver: true });
    expect(plays).toEqual(["quiz"]);
    after(() => table.host({ type: "startRound" }));
    for (let moments = 0; moments < 60; moments += 1) after(() => table.untilNext());
    expect(plays).toEqual(["quiz", "quiz"]);
  });

  it("leaves out a segment that was only opened, or stopped before any answer", () => {
    const table = setTable();
    table.join("أ", "ب");
    const { plays, after } = counterFor(table);
    after(choose(table, "word"));
    after(choose(table, "fast"));
    after(() => table.host({ type: "startRound" }));
    after(choose(table, "idle"));
    expect(plays).toEqual([]);
  });

  it("counts the turns of everyone as one, until the host chooses the segment again", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const { plays, after } = counterFor(table);
    const talkOnce = () => {
      table.wait(1000);
      after(() => table.host({ type: "draw", after: table.game.stage?.id ?? null }));
      after(() => table.host({ type: "begin", turn: turnOn(table).id }));
      after(() => table.host({ type: "finish", turn: turnOn(table).id }));
    };
    after(choose(table, "hello"));
    talkOnce();
    talkOnce();
    expect(plays).toEqual(["hello"]);
    after(choose(table, "hello"));
    talkOnce();
    expect(plays).toEqual(["hello", "hello"]);
  });

  it("counts a poll once, although the answers in it are followed by someone who says why", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    const { plays, after } = counterFor(table);
    after(choose(table, "poll"));
    after(() => openRound(table, "poll"));
    for (let moments = 0; moments < 80; moments += 1) after(() => table.untilNext());
    expect(plays).toEqual(["poll"]);
  });
});
