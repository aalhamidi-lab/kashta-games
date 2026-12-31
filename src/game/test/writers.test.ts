import { describe, expect, it } from "vitest";

import { bluffOn, funnyOn } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const HOST = "host-phone";

const GAMES = [
  { segment: "bluff", type: "writeLie", on: bluffOn, asked: (table: Table) => bluffOn(table).question.id },
  { segment: "funny", type: "writeEnding", on: funnyOn, asked: (table: Table) => funnyOn(table).opening },
] as const;

type Played = (typeof GAMES)[number];

// what: everyone whose name is given plays and writes, and the host does too when they have a name.
const written = ({ segment, type, on }: Played, { host, seated }: { host: string | null; seated?: string }) => {
  const table = setTable();
  table.join("أ", "ب", "ج");
  if (host !== null) table.host({ type: "join", name: host, isReturning: false });
  if (seated !== undefined) table.host({ type: "seat", name: seated });
  table.host({ type: "segment", segment });
  table.host({ type: "startRound" });
  const { id: game, no } = on(table);
  for (const { id: person, device, name } of table.game.people) {
    table.act(device ?? HOST, { type, game, no, person, text: `شي من ${name}` });
  }
  return table;
};

describe.each(GAMES)("what was written in «$segment»", played => {
  const { on, asked } = played;

  it("comes to a host who plays at the same moment as to everyone", () => {
    const table = written(played, { host: "المدير" });
    expect(on(table).step).toBe("choosing");
    const answersOf = (device: string) => {
      const { stage } = table.view(device);
      return stage !== null && "answers" in stage ? stage.answers.map(({ text }) => text) : [];
    };
    expect(answersOf("أ").length).toBeGreaterThan(3);
    expect(answersOf("أ")).toEqual(answersOf(HOST));
  });

  it("comes to everyone at once when a phone goes around", () => {
    expect(on(written(played, { host: null, seated: "أمي" })).step).toBe("choosing");
  });

  it("does not wait for a reader who has gone", () => {
    const table = written(played, { host: null });
    expect(on(table).step).toBe("checking");
    table.drop(HOST);
    expect(on(table).step).toBe("choosing");
  });

  it("goes for everyone together with what it was written for, and costs nobody anything", () => {
    const table = written(played, { host: "المدير" });
    const before = asked(table);
    const { id: game, no } = on(table);
    expect(table.act("أ", { type: "swap", game, no })).toBe("notHost");
    expect(table.host({ type: "swap", game, no })).toBeNull();
    expect(on(table)).toMatchObject({ step: "writing", no, isSwapped: true, votes: {} });
    expect(asked(table)).not.toBe(before);
    expect(table.points()).toEqual([0, 0, 0, 0]);
    expect(table.host({ type: "swap", game, no })).toBe("movedOn");
  });
});
