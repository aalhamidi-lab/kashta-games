import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { DESCRIBE_SECONDS, holdsText, LATE_BAN_MS, SETTLE_MS } from "#game/index.ts";
import { phoneOf, tabooOn } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const begin = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "taboo" });
  const refusal = table.host({ type: "startRound" });
  return { table, refusal };
};

const describeNow = (table: Table) => {
  const { id: game, no, speaker } = tabooOn(table);
  return table.act(phoneOf(table, speaker), { type: "describe", game, no });
};

const guesserOf = (table: Table) => {
  const { speaker, judge } = tabooOn(table);
  return table.game.people.find(({ id }) => id !== speaker && id !== judge)?.id ?? "";
};

const tapOn = (table: Table) => {
  const { id: game, card } = tabooOn(table);
  return { game, card: card?.id ?? "none", at: table.now };
};

const gotWord = (table: Table) =>
  table.act(phoneOf(table, tabooOn(table).speaker), { type: "gotWord", ...tapOn(table), person: guesserOf(table) });

const pointsOf = (table: Table, person: string) => table.game.people.find(({ id }) => id === person)?.points;

describe("«قول بس لا تقول»", () => {
  it("needs three people: one describes, one judges and the others guess", () => {
    expect(begin("أ", "ب").refusal).toBe("needsThreePlayers");
    const { table } = begin("أ", "ب", "ج");
    const { speaker, judge, total } = tabooOn(table);
    expect(speaker).not.toBe(judge);
    expect(total).toBe(3);
  });

  it("shows the word to whoever describes and to the judge, and to nobody else", () => {
    const { table } = begin("أ", "ب", "ج", "د");
    describeNow(table);
    const { speaker, judge, card } = tabooOn(table);
    const word = JSON.stringify(card?.banned);
    for (const { id, device } of table.game.people) {
      const mayRead = id === speaker || id === judge;
      expect(JSON.stringify(table.view(device ?? "")).includes(word)).toBe(mayRead);
      expect(table.view(device ?? "").stage).toMatchObject({ isDescribing: id === speaker, isJudging: id === judge });
    }
    for (const device of ["host-phone", "stranger"]) expect(table.view(device).stage).toMatchObject({ card: null });
  });

  it("gives three to each of the two for every word", () => {
    const { table } = begin("أ", "ب", "ج");
    describeNow(table);
    const { speaker } = tabooOn(table);
    const guesser = guesserOf(table);
    gotWord(table);
    gotWord(table);
    table.wait(DESCRIBE_SECONDS * 1000 + SETTLE_MS);
    expect(tabooOn(table).step).toBe("said");
    expect([pointsOf(table, speaker), pointsOf(table, guesser)]).toEqual([6, 6]);
    expect(tabooOn(table).said.map(({ result }) => result)).toEqual(["got", "got", "left"]);
  });

  it("takes a word back when the judge heard one that is not allowed", () => {
    const { table } = begin("أ", "ب", "ج");
    describeNow(table);
    const { speaker, judge } = tabooOn(table);
    const tap = tapOn(table);
    gotWord(table);
    expect(table.act(phoneOf(table, speaker), { type: "banWord", ...tap })).toBe("notYourTurn");
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tap })).toBeNull();
    table.sleep(LATE_BAN_MS);
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tapOn(table) })).toBeNull();
    table.wait(DESCRIBE_SECONDS * 1000 + SETTLE_MS);
    expect(tabooOn(table).said.map(({ result }) => result)).toEqual(["banned", "banned", "left"]);
    expect(table.points()).toEqual([0, 0, 0]);
  });

  it("takes a press right after a new word for the word before it", () => {
    const { table } = begin("أ", "ب", "ج");
    describeNow(table);
    const { speaker, judge } = tabooOn(table);
    gotWord(table);
    table.sleep(250);
    const { card } = tabooOn(table);
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tapOn(table) })).toBeNull();
    expect(tabooOn(table)).toMatchObject({ card, said: [{ result: "banned", by: null }] });
    table.act(phoneOf(table, speaker), { type: "passWord", ...tapOn(table) });
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tapOn(table) })).toBe("movedOn");
  });

  it("lets the judge take back the last word after the time is over, with its points", () => {
    const { table } = begin("أ", "ب", "ج");
    describeNow(table);
    const { judge } = tabooOn(table);
    const tap = tapOn(table);
    gotWord(table);
    table.wait(DESCRIBE_SECONDS * 1000 + SETTLE_MS);
    expect(Math.max(...table.points())).toBe(3);
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tap })).toBeNull();
    expect(table.points()).toEqual([0, 0, 0]);
    expect(table.act(phoneOf(table, judge), { type: "banWord", ...tap })).toBe("movedOn");
  });

  it("shows a host nothing when the describer's phone is lost, before they take the host's", () => {
    const { table } = begin("أ", "ب", "ج", "د");
    describeNow(table);
    const { id: game, no, speaker, card } = tabooOn(table);
    table.drop(phoneOf(table, speaker));
    expect(table.view("host-phone").stage).toMatchObject({ card: null, mustHandOver: true, isDescribing: false });
    expect(gotWord(table)).toBe("notYourTurn");
    expect(table.host({ type: "takeCard", game, no })).toBeNull();
    expect(table.view("host-phone").stage).toMatchObject({ card, mustHandOver: false, isDescribing: true });
    expect(gotWord(table)).toBeNull();
  });

  it("shows a host nothing when the judge's phone is lost, and whoever describes judges too", () => {
    const { table } = begin("أ", "ب", "ج", "د");
    describeNow(table);
    const { speaker, judge } = tabooOn(table);
    table.drop(phoneOf(table, judge));
    expect(table.view("host-phone").stage).toMatchObject({ card: null, mustHandOver: false, isJudging: false });
    expect(table.view(phoneOf(table, speaker)).stage).toMatchObject({ isDescribing: true, isJudging: true });
  });

  it("counts a word that was guessed just before the end, and none after it", () => {
    const { table } = begin("أ", "ب", "ج");
    describeNow(table);
    const { speaker } = tabooOn(table);
    const command = { type: "gotWord", ...tapOn(table), person: guesserOf(table) } as const;
    table.sleep(DESCRIBE_SECONDS * 1000 + 200);
    const phone = phoneOf(table, speaker);
    expect(table.act(phone, { ...command, at: table.now })).toBe("late");
    expect(table.act(phone, { ...command, at: table.now - 300 })).toBeNull();
  });

  it("gives no word to the judge or to whoever describes", () => {
    const { table } = begin("أ", "ب", "ج");
    describeNow(table);
    const { speaker, judge } = tabooOn(table);
    const phone = phoneOf(table, speaker);
    for (const person of [speaker, judge]) {
      expect(table.act(phone, { type: "gotWord", ...tapOn(table), person })).toBe("movedOn");
    }
  });

  it("lets everyone describe once and judge once, and then it is over", () => {
    const { table } = begin("أ", "ب", "ج", "د");
    const speakers: string[] = [];
    for (let turn = 1; turn <= 4; turn += 1) {
      const { id: game, no, speaker } = tabooOn(table);
      speakers.push(speaker);
      describeNow(table);
      table.host({ type: "push", game, step: `talking${no}` });
      table.host({ type: "push", game, step: `said${no}` });
    }
    expect(new Set(speakers).size).toBe(4);
    expect(tabooOn(table).step).toBe("over");
    const parts = table.game.people.map(({ parts: { describe: one, judge } }) => [one, judge]);
    expect(parts.map(([one]) => one)).toEqual([1, 1, 1, 1]);
    expect(Math.max(...parts.map(([, judge = 0]) => judge))).toBeLessThanOrEqual(2);
  });

  it("goes on when whoever describes leaves, and finds another judge when the judge does", () => {
    const { table } = begin("أ", "ب", "ج", "د", "هـ");
    describeNow(table);
    const { judge, speaker } = tabooOn(table);
    table.host({ type: "unseat", person: judge });
    table.settle();
    expect([judge, speaker]).not.toContain(tabooOn(table).judge);
    table.host({ type: "unseat", person: speaker });
    table.settle();
    expect(tabooOn(table)).toMatchObject({ step: "ready", no: 1 });
    expect(tabooOn(table).speaker).not.toBe(speaker);
  });

  it("keeps whoever stepped out for the end of the round", () => {
    const { table } = begin("أ", "ب", "ج");
    const { id: game, no, speaker } = tabooOn(table);
    expect(table.host({ type: "passSpeaker", game, no })).toBeNull();
    expect(tabooOn(table).speaker).not.toBe(speaker);
    expect(tabooOn(table)).toMatchObject({ no: 1, total: 3 });
    expect(tabooOn(table).queue.at(-1)).toBe(speaker);
  });

  it("is played on one phone, with the judge beside whoever holds it", () => {
    const table = setTable();
    for (const name of ["سعد", "نورة", "الجد"]) table.host({ type: "seat", name });
    table.host({ type: "segment", segment: "taboo" });
    table.host({ type: "startRound" });
    describeNow(table);
    expect(table.view("host-phone").stage).toMatchObject({ isDescribing: true, isJudging: true });
    expect(gotWord(table)).toBeNull();
    expect(table.host({ type: "banWord", ...tapOn(table) })).toBeNull();
  });

  it("never forbids a word that the word itself holds", () => {
    for (const { word, banned } of bundledBank.taboos) {
      expect(banned.filter(one => holdsText(word, one) || holdsText(one, word))).toEqual([]);
    }
  });
});
