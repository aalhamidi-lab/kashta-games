import { describe, expect, it } from "vitest";

import { DESCRIBE_SECONDS, SETTLE_MS } from "#game/index.ts";
import { phoneOf, tabooOn, taleOn } from "#game/test/party.ts";
import { setTable, turnOn, type Table } from "#game/test/table.ts";

const SIX = ["أ", "ب", "ج", "د", "هـ", "و"];

const talkFor = (names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "talk" });
  table.host({ type: "draw", after: null });
  return table;
};

const beginTurn = (table: Table) => table.host({ type: "begin", turn: turnOn(table).id });

const talkNow = (table: Table, value: number) => {
  const { id, speaker } = turnOn(table);
  beginTurn(table);
  table.host({ type: "finish", turn: id });
  for (const rater of table.game.people) {
    if (rater.id !== speaker) table.act(phoneOf(table, rater.id), { type: "rate", turn: id, value });
  }
  return speaker;
};

const drawNext = (table: Table) => table.host({ type: "draw", after: turnOn(table).id });

// what: this many people take their turns, one after the other, and the next one is not drawn yet.
const talkInTurn = (table: Table, values: number[]) =>
  values.map((value, at) => {
    if (at > 0) drawNext(table);
    return talkNow(table, value);
  });

const pointsOf = (table: Table, id: string) => table.game.people.find(person => person.id === id)?.points;
const lapOn = (table: Table) => table.view("host-phone").laps[0];
const leaveFor = (table: Table, segment: "quiz" | "closing") => table.host({ type: "segment", segment });

describe("a lap in which everyone gets a turn", () => {
  it("lets no points count before all six had their turn, and then all of them at once", () => {
    const table = talkFor(SIX);
    const early = talkInTurn(table, [8, 9, 7, 10, 6]);
    expect(table.points()).toEqual([0, 0, 0, 0, 0, 0]);
    expect(lapOn(table)?.waiting).toHaveLength(1);
    drawNext(table);
    const last = talkNow(table, 5);
    expect([...early, last].map(id => pointsOf(table, id))).toEqual([8, 9, 7, 10, 6, 5]);
    expect(table.view("host-phone").laps).toEqual([]);
  });

  it("keeps the points of two when the host leaves, shows them to everyone, and calls only the other four", () => {
    const table = talkFor(SIX);
    const early = talkInTurn(table, [8, 9]);
    leaveFor(table, "quiz");
    expect(table.points()).toEqual([0, 0, 0, 0, 0, 0]);
    expect(table.view("و").laps).toMatchObject([{ segment: "talk" }]);
    expect(table.view("و").people.find(({ id }) => id === early[0])).toMatchObject({ points: 0, held: 8 });

    expect(table.host({ type: "resume", segment: "talk" })).toBeNull();
    expect(turnOn(table).phase).toBe("ready");
    const late = talkInTurn(table, [7, 7, 7, 7]);
    expect(new Set([...early, ...late]).size).toBe(6);
    expect(early.map(id => pointsOf(table, id))).toEqual([8, 9]);
    expect(late.map(id => pointsOf(table, id))).toEqual([7, 7, 7, 7]);
  });

  it.each(["talking", "rating"] as const)("calls whoever was cut off while %s first, and keeps their turn", phase => {
    const table = talkFor(SIX);
    talkInTurn(table, [8]);
    drawNext(table);
    beginTurn(table);
    const { id, speaker } = turnOn(table);
    if (phase === "rating") table.host({ type: "finish", turn: id });
    leaveFor(table, "quiz");
    expect(lapOn(table)?.waiting).toHaveLength(5);
    table.host({ type: "resume", segment: "talk" });
    expect(turnOn(table).speaker).toBe(speaker);
  });

  it("does not wait for whoever left or is marked as not here with no phone open, but does for whoever was put off", () => {
    const table = talkFor(["أ", "ب", "ج", "د"]);
    const [first = ""] = talkInTurn(table, [8]);
    drawNext(table);
    const { speaker: passed } = turnOn(table);
    drawNext(table);
    expect(lapOn(table)?.waiting).toHaveLength(3);
    const [gone = "", absent = ""] = lapOn(table)?.waiting.filter(id => id !== passed) ?? [];
    table.host({ type: "unseat", person: gone });
    expect(pointsOf(table, first)).toBe(0);
    expect(table.act(phoneOf(table, first), { type: "excuse", segment: "talk", person: absent })).toBe("notHost");
    expect(table.host({ type: "excuse", segment: "talk", person: absent }), "their phone is open").toBe("phoneIsHere");
    table.drop(phoneOf(table, absent));
    expect(table.host({ type: "excuse", segment: "talk", person: absent })).toBeNull();
    expect(table.view(phoneOf(table, first)).excused).toEqual([{ segment: "talk", people: [absent] }]);
    expect(pointsOf(table, first)).toBe(0);
    // why: the one who left may be the one who was up, and then nobody is.
    if (table.game.stage === null) table.host({ type: "draw", after: null });
    if (turnOn(table).speaker !== passed) drawNext(table);
    talkNow(table, 6);
    expect(pointsOf(table, first)).toBe(8);
  });

  it("never settles the points because the host kept passing over people whose phones are open", () => {
    const table = talkFor(["أ", "ب", "ج"]);
    const [first = ""] = talkInTurn(table, [8]);
    for (const press of ["one", "two", "three", "four", "five"]) {
      expect(drawNext(table), press).toBeNull();
      expect(turnOn(table).speaker).not.toBe(first);
    }
    expect(pointsOf(table, first)).toBe(0);
    expect(lapOn(table)?.waiting).toHaveLength(2);
    expect(table.view(phoneOf(table, first)).excused).toEqual([]);
  });

  it("lets only whoever is called give up their turn, and then the points do not wait for them", () => {
    const table = talkFor(["أ", "ب", "ج"]);
    const [first = ""] = talkInTurn(table, [8]);
    drawNext(table);
    const { id, speaker } = turnOn(table);
    expect(table.host({ type: "decline", stage: id, person: speaker })).toBe("notYourTurn");
    expect(table.act(phoneOf(table, first), { type: "decline", stage: id, person: speaker })).toBe("notYourTurn");
    expect(table.act(phoneOf(table, speaker), { type: "decline", stage: id, person: speaker })).toBeNull();
    const last = turnOn(table);
    expect([first, speaker]).not.toContain(last.speaker);
    expect(pointsOf(table, first)).toBe(0);
    expect(
      table.act(phoneOf(table, last.speaker), { type: "decline", stage: last.id, person: last.speaker })
    ).toBeNull();
    expect(pointsOf(table, first)).toBe(8);
    expect(table.game.stage).toBeNull();
  });

  it("writes it for everyone when the host goes on without the last one, whose phone is closed", () => {
    const table = talkFor(["أ", "ب"]);
    const [first = ""] = talkInTurn(table, [8]);
    drawNext(table);
    const { speaker } = turnOn(table);
    const miss = () => table.host({ type: "miss", stage: turnOn(table).id, person: speaker });
    expect(miss()).toBe("phoneIsHere");
    expect(table.view("host-phone").stage).toMatchObject({ mayMiss: false });
    table.drop(phoneOf(table, speaker));
    expect(table.view("host-phone").stage).toMatchObject({ mayMiss: true });
    drawNext(table);
    expect(pointsOf(table, first), "putting it off takes nothing").toBe(0);
    expect(miss()).toBeNull();
    expect(pointsOf(table, first)).toBe(8);
    expect(table.view(phoneOf(table, first)).excused).toEqual([{ segment: "talk", people: [speaker] }]);
    table.host({ type: "draw", after: null });
    expect(turnOn(table).phase).toBe("ready");
  });

  it("puts off people without phones for as long as it is pressed, and leaves them out only when it is said", () => {
    const table = setTable();
    for (const name of ["نورة", "سعد", "فهد"]) table.host({ type: "seat", name });
    table.host({ type: "segment", segment: "talk" });
    table.host({ type: "draw", after: null });
    const { id, speaker: first } = turnOn(table);
    beginTurn(table);
    table.host({ type: "finish", turn: id });
    table.host({ type: "judge", turn: id, value: 9 });
    drawNext(table);
    expect(table.view("host-phone").stage).toMatchObject({ mayMiss: false });
    for (const press of ["one", "two", "three", "four", "five"]) expect(drawNext(table), press).toBeNull();
    expect(pointsOf(table, first)).toBe(0);
    expect(lapOn(table)?.waiting).toHaveLength(2);
    expect(table.view("host-phone").stage).toMatchObject({ mayMiss: true });
    const { id: stage, speaker: person } = turnOn(table);
    expect(table.host({ type: "miss", stage, person })).toBeNull();
    expect(lapOn(table)?.waiting).toEqual([turnOn(table).speaker]);
    expect(table.view("host-phone").excused).toEqual([{ segment: "talk", people: [person] }]);
    drawNext(table);
    table.host({ type: "segment", segment: "tale" });
    table.host({ type: "startRound" });
    expect(table.view("host-phone").stage, "nobody was put off in this one yet").toMatchObject({ mayMiss: false });
  });

  it("forgets who was not here as soon as the next lap opens, and lets anyone in it change places", () => {
    const table = setTable();
    for (const name of ["نورة", "سعد", "فهد"]) table.host({ type: "seat", name });
    table.host({ type: "segment", segment: "wisdom" });
    table.host({ type: "draw", after: null });
    const speakOnce = () => {
      const { id } = turnOn(table);
      beginTurn(table);
      table.host({ type: "finish", turn: id });
      table.host({ type: "judge", turn: id, value: 7 });
    };
    speakOnce();
    drawNext(table);
    drawNext(table);
    drawNext(table);
    for (const which of ["second", "third"]) {
      const { id: stage, speaker: person } = turnOn(table);
      expect(table.host({ type: "miss", stage, person }), which).toBeNull();
    }
    expect(table.view("host-phone").excused[0]?.people).toHaveLength(2);
    table.host({ type: "draw", after: null });
    expect(table.view("host-phone").stage).toMatchObject({ isLast: false });
    speakOnce();
    expect(table.view("host-phone").excused).toEqual([]);
    drawNext(table);
    expect(table.view("host-phone").stage).toMatchObject({ isLast: false });
    expect(lapOn(table)?.waiting).toHaveLength(2);
  });

  it("does not let the host close a rating before most have rated", () => {
    const table = talkFor(["أ", "ب", "ج", "د"]);
    const { id, speaker } = turnOn(table);
    beginTurn(table);
    table.host({ type: "finish", turn: id });
    const close = () => table.host({ type: "judge", turn: id, value: null });
    const [one, two] = table.game.people.filter(person => person.id !== speaker).map(person => person.id);
    expect(close()).toBe("stillChoosing");
    table.act(phoneOf(table, one ?? ""), { type: "rate", turn: id, value: 4 });
    expect(close()).toBe("stillChoosing");
    table.act(phoneOf(table, two ?? ""), { type: "rate", turn: id, value: 8 });
    expect(table.view("host-phone").stage).toMatchObject({ mayClose: true });
    expect(close()).toBeNull();
    expect(turnOn(table).average).toBe(6);
  });

  it.each(["taboo", "tale"] as const)("lets whoever is called in %s give up their turn, and nobody else", segment => {
    const table = setTable();
    table.join("أ", "ب", "ج", "د");
    table.host({ type: "segment", segment });
    table.host({ type: "startRound" });
    const calledNow = () => {
      const { id: game, no } = segment === "taboo" ? tabooOn(table) : taleOn(table);
      return { person: segment === "taboo" ? tabooOn(table).speaker : taleOn(table).teller, game, no };
    };
    const { person, game } = calledNow();
    expect(table.host({ type: "decline", stage: game, person })).toBe("notYourTurn");
    expect(table.act(phoneOf(table, person), { type: "decline", stage: game, person })).toBeNull();
    expect(calledNow()).toMatchObject({ no: 1 });
    expect(calledNow().person).not.toBe(person);
    expect(table.game.laps[segment === "taboo" ? "describe" : "tale"]?.had).toEqual([person]);
    const { person: next } = calledNow();
    expect(table.host({ type: "miss", stage: game, person: next })).toBe("phoneIsHere");
    table.drop(phoneOf(table, next));
    expect(table.host({ type: "miss", stage: game, person: next })).toBeNull();
    expect(table.view("host-phone").excused).toEqual([{ segment, people: [next] }]);
  });

  it("waits again for whoever opens the game after the host said they are not here", () => {
    const table = talkFor(["أ", "ب", "ج"]);
    const [first = ""] = talkInTurn(table, [8]);
    const [back = "", other = ""] = lapOn(table)?.waiting ?? [];
    const phone = phoneOf(table, back);
    table.drop(phone);
    table.host({ type: "excuse", segment: "talk", person: back });
    expect(lapOn(table)?.waiting).toEqual([other]);
    table.present.add(phone);
    table.settle();
    expect(lapOn(table)?.waiting).toHaveLength(2);
    expect(table.view("host-phone").excused).toEqual([]);
    drawNext(table);
    talkNow(table, 7);
    drawNext(table);
    talkNow(table, 7);
    expect(pointsOf(table, first)).toBe(8);
  });

  it("counts the turns that are left the way the points wait for them", () => {
    const table = talkFor(["أ", "ب", "ج", "د"]);
    talkInTurn(table, [8]);
    table.join("هـ");
    const seen = table.view("host-phone");
    expect(seen.stage).toMatchObject({ left: seen.laps[0]?.waiting.length });
    expect(seen.stage).toMatchObject({ left: 3 });
  });

  it("gives whoever comes late a turn, but does not keep the others waiting for it", () => {
    const table = talkFor(["أ", "ب"]);
    const [first = ""] = talkInTurn(table, [8]);
    table.join("ج");
    drawNext(table);
    const drawn = turnOn(table).speaker;
    talkNow(table, 6);
    if (table.game.people.find(({ id }) => id === drawn)?.name === "ج") {
      drawNext(table);
      talkNow(table, 6);
    }
    expect(pointsOf(table, first)).toBe(8);
    drawNext(table);
    expect(turnOn(table).phase).toBe("ready");
  });

  it("holds back only the second lap when the second one is cut", () => {
    const table = talkFor(["أ", "ب", "ج"]);
    talkInTurn(table, [8, 8, 8]);
    drawNext(table);
    const again = talkNow(table, 5);
    leaveFor(table, "closing");
    expect(table.points()).toEqual([8, 8, 8]);
    expect(table.view("أ").people.find(({ id }) => id === again)).toMatchObject({ points: 8, held: 5 });
  });

  it("crowns without the points of a lap that was cut", () => {
    const table = talkFor(SIX);
    talkInTurn(table, [10, 10]);
    leaveFor(table, "closing");
    expect(table.points()).toEqual([0, 0, 0, 0, 0, 0]);
    expect(table.view("أ").laps).toMatchObject([{ segment: "talk" }]);
  });

  it("goes on with the tales and the words from where they were cut", () => {
    const table = setTable();
    table.join("أ", "ب", "ج", "د");
    table.host({ type: "segment", segment: "tale" });
    table.host({ type: "startRound" });
    const { id: game, no, teller } = taleOn(table);
    table.act(phoneOf(table, teller), { type: "chooseTale", game, no, isTrue: true });
    leaveFor(table, "quiz");
    table.host({ type: "resume", segment: "tale" });
    expect(taleOn(table)).toMatchObject({ teller, step: "ready", total: 4 });

    table.host({ type: "resume", segment: "taboo" });
    const { id, no: turn, speaker } = tabooOn(table);
    table.host({ type: "describe", game: id, no: turn });
    table.wait(DESCRIBE_SECONDS * 500);
    const { card } = tabooOn(table);
    const { judge } = tabooOn(table);
    const guesser = table.game.people.find(one => one.id !== speaker && one.id !== judge)?.id ?? "";
    table.act(phoneOf(table, speaker), {
      type: "gotWord",
      game: id,
      card: card?.id ?? "",
      at: table.now,
      person: guesser,
    });
    leaveFor(table, "quiz");
    table.sleep(SETTLE_MS);
    expect(table.earned(speaker)).toBe(0);
    table.host({ type: "resume", segment: "taboo" });
    expect(tabooOn(table).speaker).toBe(speaker);
  });
});
