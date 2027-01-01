import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { GUESS_SECONDS, OUTSIDER_OPTIONS, SETTLE_MS, VOTE_SECONDS } from "#game/index.ts";
import { outsiderMove, outsiderOn, phoneOf } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const PHONES = ["أ", "ب", "ج", "د"];

const begin = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "outsider" });
  const refusal = table.host({ type: "startRound" });
  return { table, refusal };
};

const playUntil = (table: Table, step: string) => {
  for (let move = 0; move < 60 && outsiderOn(table).step !== step; move += 1) {
    table.act(...outsiderMove(table, outsiderOn(table), () => 0));
  }
};

const votesFor = (table: Table, suspectOf: (voter: string) => string) => {
  const { id: game, order } = outsiderOn(table);
  for (const person of order) {
    table.act(phoneOf(table, person), { type: "vote", game, person, suspect: suspectOf(person) });
  }
};

const others = (table: Table) => outsiderOn(table).order.filter(id => id !== outsiderOn(table).outsider);
const pointsOf = (table: Table, person: string) => table.game.people.find(({ id }) => id === person)?.points;

const guess = (table: Table, isRight: boolean) => {
  const { id: game, options, word, outsider } = outsiderOn(table);
  const option = options.findIndex(one => (one === word) === isRight);
  return table.act(phoneOf(table, outsider), { type: "guessTopic", game, option });
};

describe("«برا السالفة»", () => {
  it("needs three people", () => {
    expect(begin("أ", "ب").refusal).toBe("needsThreePlayers");
    expect(begin("أ", "ب", "ج").refusal).toBeNull();
  });

  it("gives everyone the word except one, and nobody else learns who that is", () => {
    const { table } = begin(...PHONES);
    const { word, outsider } = outsiderOn(table);
    for (const { id, device } of table.game.people) {
      const { stage } = table.view(device ?? "");
      expect(stage).toMatchObject({
        mine: { person: id, word: id === outsider ? null : word },
        outsider: null,
        options: [],
        word: null,
      });
    }
    for (const device of ["host-phone", "stranger"]) expect(JSON.stringify(table.view(device))).not.toContain(word);
  });

  it("makes everyone ask once and answer once", () => {
    const { table } = begin(...PHONES);
    const { pairs, order } = outsiderOn(table);
    expect(new Set(pairs.map(({ from }) => from))).toEqual(new Set(order));
    expect(new Set(pairs.map(({ to }) => to))).toEqual(new Set(order));
    expect(pairs).toHaveLength(order.length);
    expect(pairs.every(({ from, to }) => from !== to)).toBe(true);
  });

  it("goes on by itself once everyone has read their card, and lets those two say that they are done", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "asking");
    const { id: game, pairs, order } = outsiderOn(table);
    const [first] = pairs;
    const watcher = order.find(id => id !== first?.from && id !== first?.to) ?? "";
    expect(table.act(phoneOf(table, watcher), { type: "nextPair", game, pair: 0 })).toBe("notYourTurn");
    expect(table.act(phoneOf(table, first?.to ?? ""), { type: "nextPair", game, pair: 0 })).toBeNull();
    expect(table.act(phoneOf(table, first?.to ?? ""), { type: "nextPair", game, pair: 0 })).not.toBeNull();
    expect(outsiderOn(table).pair).toBe(1);
  });

  it("offers another lap of questions before the vote", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "asking");
    const { id: game, pairs } = outsiderOn(table);
    expect(table.host({ type: "askMore", game })).toBe("movedOn");
    for (const [pair] of pairs.entries()) table.host({ type: "nextPair", game, pair });
    expect(table.host({ type: "askMore", game })).toBeNull();
    expect(outsiderOn(table).pairs).toHaveLength(PHONES.length * 2);
  });

  it("gives five to whoever finds them, and five to the one who knows the word all the same", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "voting");
    const { outsider } = outsiderOn(table);
    const [first = ""] = others(table);
    votesFor(table, voter => (voter === outsider ? first : outsider));
    expect(outsiderOn(table).step).toBe("guessing");
    guess(table, true);
    expect(others(table).map(id => pointsOf(table, id))).toEqual([5, 5, 5]);
    expect(pointsOf(table, outsider)).toBe(5);
  });

  it("gives ten to whoever is not found, and a tie is not found", () => {
    const { table } = begin(...PHONES, "هـ");
    playUntil(table, "voting");
    const { outsider } = outsiderOn(table);
    const [a = "", b = ""] = others(table);
    votesFor(table, voter => (voter === a || voter === b ? outsider : a));
    guess(table, false);
    expect(table.view("أ").stage).toMatchObject({ isCaught: false });
    expect([a, b, outsider].map(id => pointsOf(table, id))).toEqual([5, 5, 10]);
  });

  it("never lets anyone vote for themselves, twice or for somebody else", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "voting");
    const { id: game, order } = outsiderOn(table);
    const [one = "", two = ""] = order;
    const phone = phoneOf(table, one);
    expect(table.act(phone, { type: "vote", game, person: one, suspect: one })).toBe("movedOn");
    expect(table.act(phone, { type: "vote", game, person: two, suspect: one })).toBe("notYourTurn");
    expect(table.act(phone, { type: "vote", game, person: one, suspect: two })).toBeNull();
    expect(table.act(phone, { type: "vote", game, person: one, suspect: two })).toBe("alreadyAnswered");
    expect(table.view("ب").stage).toMatchObject({ voted: [one], votes: {} });
  });

  it("counts the one who was suspected without the button when the time is over", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "voting");
    const { id: game, outsider } = outsiderOn(table);
    const [one = ""] = others(table);
    table.act(phoneOf(table, one), { type: "lean", game, person: one, choice: outsider });
    expect(outsiderOn(table).votes).toEqual({});
    table.wait(VOTE_SECONDS * 1000 + SETTLE_MS);
    expect(outsiderOn(table)).toMatchObject({ step: "guessing", votes: { [one]: outsider } });
    guess(table, false);
    expect(pointsOf(table, one)).toBe(5);
  });

  it("does not wait for ever for a vote or for the word", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "voting");
    table.wait(VOTE_SECONDS * 1000 + SETTLE_MS);
    expect(outsiderOn(table).step).toBe("guessing");
    table.wait(GUESS_SECONDS * 1000 + SETTLE_MS);
    expect(outsiderOn(table)).toMatchObject({ step: "done", gains: {} });
  });

  it("ends when the one who was out leaves, and passes over a question for whoever left", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "asking");
    const [first] = outsiderOn(table).pairs;
    const isOut = first?.from === outsiderOn(table).outsider;
    table.host({ type: "unseat", person: first?.from ?? "" });
    table.settle();
    if (isOut) expect(outsiderOn(table)).toMatchObject({ step: "done", gains: {} });
    else expect(outsiderOn(table).pair).toBeGreaterThan(0);
  });

  it("is over without points when the one who was out is sent away in the middle of the vote", () => {
    const { table } = begin(...PHONES);
    playUntil(table, "voting");
    const { id: game, order, outsider } = outsiderOn(table);
    const voter = order.find(id => id !== outsider) ?? "";
    table.act(phoneOf(table, voter), { type: "vote", game, person: voter, suspect: outsider });
    table.host({ type: "unseat", person: outsider });
    table.settle();
    expect(outsiderOn(table)).toMatchObject({ step: "done", votes: {}, gains: {} });
    const { name } = table.game.dismissed[0] ?? { name: "" };
    const device = table.game.dismissed[0]?.device ?? "";
    table.host({ type: "letBack", person: outsider });
    expect(table.act(device, { type: "join", name, isReturning: false })).toBeNull();
    expect(table.view("host-phone").stage).toMatchObject({ step: "done", hasLeft: true });
  });

  it("leaves the card of someone whose phone is away open while the others hide theirs", () => {
    const { table } = begin("أ", "ب", "ج");
    table.drop("ج");
    table.wait(60_000);
    const { id: game } = outsiderOn(table);
    const [one, , away] = table.game.people.map(({ id }) => id);
    expect(table.host({ type: "openCard", game, person: away ?? "" })).toBeNull();
    table.act("أ", { type: "closeCard", game, person: one ?? "" });
    expect(table.view("host-phone").stage).toMatchObject({ held: { person: away }, seen: [one] });
  });

  it("shows each card on the phone that goes around, and only while it is open", () => {
    const table = setTable();
    table.join("أ");
    table.seat("نورة", "الجد");
    table.host({ type: "segment", segment: "outsider" });
    table.host({ type: "startRound" });
    const { id: game, word, outsider } = outsiderOn(table);
    const [guest = "", ...rest] = table.game.people.map(({ id }) => id);
    const card = { person: guest, word: guest === outsider ? null : word };
    expect(table.view("host-phone").stage).toMatchObject({ guests: [guest, ...rest], held: null });
    expect(table.act("أ", { type: "openCard", game, person: guest })).toBe("notYourTurn");
    expect(table.host({ type: "openCard", game, person: guest })).toBeNull();
    expect(table.view("host-phone").stage).toMatchObject({ held: card });
    expect(table.view("أ").stage).toMatchObject({ held: null });
    table.host({ type: "closeCard", game, person: guest });
    expect(table.view("host-phone").stage).toMatchObject({ held: null, seen: [guest] });
  });

  it("has enough words in every topic to hide the right one among", () => {
    for (const { words } of bundledBank.outsiders) expect(words.length).toBeGreaterThanOrEqual(OUTSIDER_OPTIONS * 2);
  });
});
