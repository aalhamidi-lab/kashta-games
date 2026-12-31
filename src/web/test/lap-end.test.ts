import { describe, expect, it } from "vitest";

import { DESCRIBE_SECONDS, SETTLE_MS } from "#game/index.ts";
import { phoneOf, tabooOn } from "#game/test/party.ts";
import { askOn, openRound, setTable, turnOn, type Table } from "#game/test/table.ts";
import { leftWords, shortNotes } from "#web/copy/laps.ts";
import { stepsFor } from "#web/host/steps.ts";
import { lapEndHere } from "#web/stage/results/lap-end-here.ts";

const HOST = "host-phone";
const endOn = (table: Table) => lapEndHere(table.view(HOST));
const barOn = (table: Table) => stepsFor(table.view(HOST), true);

const talkFor = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "talk" });
  return table;
};

const drawNext = (table: Table) => {
  const { stage } = table.game;
  table.host({ type: "draw", after: stage?.kind === "turn" ? stage.id : null });
  return turnOn(table);
};

const talk = (table: Table, value: number | null) => {
  const { id, speaker } = drawNext(table);
  table.host({ type: "begin", turn: id });
  table.host({ type: "finish", turn: id });
  for (const rater of table.game.people) {
    if (value !== null && rater.id !== speaker) table.act(phoneOf(table, rater.id), { type: "rate", turn: id, value });
  }
  if (value === null) table.wait(60_000);
  return speaker;
};

const guess = (table: Table) => {
  const { id, opensAt } = askOn(table);
  table.wait(opensAt - table.now);
  for (const name of ["أ", "ب"]) table.act(name, { type: "answer", ask: id, option: 0, at: table.now });
  table.wait(1000);
  table.host({ type: "next", ask: id });
};

describe("what everyone is told when a lap ends", () => {
  it("says so only after the last one, and that the points count when there are any", () => {
    const table = talkFor("أ", "ب");
    talk(table, 8);
    expect(endOn(table)).toBeNull();
    talk(table, 6);
    expect(endOn(table)).toEqual({ title: "كملت اللفّة! وثبتت النقاط", late: null });
    table.host({ type: "segment", segment: "quiz" });
    expect(endOn(table)).toBeNull();
    expect(shortNotes(table.view(HOST))).toEqual([]);
  });

  it("says nothing of points when nobody was rated", () => {
    const table = talkFor("أ", "ب");
    talk(table, null);
    talk(table, null);
    expect(endOn(table)?.title).toBe("كملت اللفّة!");
  });

  it("gives whoever came after the last one a turn of their own, before a new lap for everyone", () => {
    const table = talkFor("أ", "ب");
    talk(table, 8);
    talk(table, 6);
    const again = { label: "لفّة ثانية", isAsked: true, question: "لفّة جديدة للكل؟" };
    expect(barOn(table)).toMatchObject({ main: null, others: [again] });
    table.join("عمتي");
    expect(endOn(table)?.late).toBe("باقي دور عمتي");
    expect(lapEndHere(table.view("عمتي"))?.late).toBe("باقي دورك");
    expect(barOn(table).main?.label).toBe("اللي بعده");
    const before = table.points();
    const speaker = talk(table, 9);
    expect(table.game.people.find(({ id }) => id === speaker)).toMatchObject({ name: "عمتي", points: 9 });
    expect(table.points().slice(0, 2)).toEqual(before.slice(0, 2));
    expect(barOn(table)).toMatchObject({ main: null, others: [again] });
  });

  it("names whoever came after a round for the next one", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "mates");
    guess(table);
    guess(table);
    table.join("عمتي");
    expect(endOn(table)?.late).toBe("دور عمتي في اللفّة الجاية");
  });

  it("goes silent when the only word of the lap is taken back after its end", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    table.host({ type: "segment", segment: "taboo" });
    table.host({ type: "startRound" });
    const describeNext = () => {
      const { id: game, no, speaker } = tabooOn(table);
      table.act(phoneOf(table, speaker), { type: "describe", game, no });
      return { game, speaker, judge: tabooOn(table).judge };
    };
    for (const _ of [1, 2]) {
      describeNext();
      table.wait(DESCRIBE_SECONDS * 1000 + SETTLE_MS);
      table.host({ type: "push", game: tabooOn(table).id, step: `said${tabooOn(table).no}` });
    }
    const { game, speaker, judge } = describeNext();
    const guesser = table.game.people.find(({ id }) => id !== speaker && id !== judge)?.id ?? "";
    const tap = { game, card: tabooOn(table).card?.id ?? "", at: table.now };
    table.act(phoneOf(table, speaker), { type: "gotWord", ...tap, person: guesser });
    table.wait(DESCRIBE_SECONDS * 1000 + SETTLE_MS);
    expect(endOn(table)?.title).toBe("كملت اللفّة! وثبتت النقاط");
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tap })).toBeNull();
    expect(endOn(table)).toBeNull();
  });

  it("tells everyone when a lap ends while something else is on", () => {
    const table = talkFor("أ", "ب");
    const first = talk(table, 8);
    table.host({ type: "segment", segment: "quiz" });
    const last = table.game.people.find(({ id }) => id !== first)?.id ?? "";
    table.host({ type: "unseat", person: last });
    expect(shortNotes(table.view(HOST))).toEqual(["كملت لفّة «اسحب وسولف» وثبتت نقاطها"]);
    table.host({ type: "startRound" });
    expect(shortNotes(table.view(HOST))).toEqual([]);
  });
});

describe("a lap that was cut", () => {
  it("names who is left, and tells whoever it is that their turn is still to come", () => {
    const table = talkFor("أ", "ب", "ج", "د", "هـ", "و");
    const first = talk(table, 8);
    table.host({ type: "segment", segment: "quiz" });
    const [lap] = table.view(HOST).laps;
    if (lap === undefined) throw new Error("the lap is gone");
    expect(leftWords(table.view(HOST), lap).title).toMatch(/^باقي من اللفّة: .*٣ غيرهم$/);
    expect(leftWords(table.view(phoneOf(table, lap.waiting[0] ?? "")), lap).title).toBe("باقي دورك");
    expect(leftWords(table.view(phoneOf(table, first)), lap).title).toMatch(/^باقي من اللفّة/);
    table.host({ type: "segment", segment: "talk" });
    expect(barOn(table).main).toMatchObject({ label: "كمّلوا اللفّة" });
  });

  it("puts the next segment of a mixed evening on the big button once the lap has ended", () => {
    const table = talkFor("أ", "ب");
    table.host({ type: "plan", rest: ["quiz", "closing"] });
    talk(table, 8);
    expect(barOn(table).main?.label).toBe("اللي بعده");
    talk(table, 8);
    expect(barOn(table).main?.label).toBe("الجاي: المسابقة");
    expect(barOn(table).others?.map(({ label }) => label)).toEqual(["لفّة ثانية", "تخطّ «المسابقة»"]);
  });
});
