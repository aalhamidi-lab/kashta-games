import { describe, expect, it } from "vitest";

import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";
import type { MatesAsk } from "#game/types.ts";

const matesOn = (table: Table): MatesAsk => {
  const ask = askOn(table);
  if (ask.kind !== "mates") throw new Error("nobody to guess about");
  return ask;
};

const nameOf = (table: Table, id: string) => table.game.people.find(person => person.id === id)?.name ?? "nobody";
const aboutOn = (table: Table) => nameOf(table, matesOn(table).about);

const seenBy = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "mates") throw new Error("nobody to guess about");
  return stage.ask;
};

const pick = (table: Table, device: string, option: number) =>
  table.act(device, { type: "answer", ask: askOn(table).id, option, at: table.now });

const tell = (table: Table, option: number, device = "host-phone") =>
  table.act(device, { type: "tell", ask: askOn(table).id, option });

const goOn = (table: Table) => {
  table.host({ type: "next", ask: askOn(table).id });
  const { stage } = table.game;
  if (stage?.kind === "round" && !stage.isOver) table.wait(askOn(table).opensAt - table.now);
};

const isOver = ({ game: { stage } }: Table) => stage?.kind === "round" && stage.isOver;

const open = (phones: string[], guests: string[] = []) => {
  const table = setTable();
  table.join(...phones);
  for (const name of guests) table.host({ type: "seat", name });
  openRound(table, "mates");
  return table;
};

describe("«تعرّف على ربعك»", () => {
  it("pays whoever guessed what the one it is about picked in secret", () => {
    const table = open(["أ", "ب", "ج"]);
    const about = aboutOn(table);
    const [right = "", wrong = ""] = ["أ", "ب", "ج"].filter(name => name !== about);
    pick(table, right, 1);
    pick(table, about, 1);
    expect(JSON.stringify(table.view(wrong)), "the pick is a secret until the end").not.toContain('"option"');
    expect(seenBy(table, wrong)).toMatchObject({ right: null, guesses: {}, isRevealed: false });
    pick(table, wrong, 0);
    table.wait(1000);
    expect(seenBy(table, right)).toMatchObject({ right: 1, isMineRight: true, nextAt: null });
    expect(seenBy(table, wrong)).toMatchObject({ mine: 0, isMineRight: false });
    expect(seenBy(table, about)).toMatchObject({ mine: 1, isMineRight: null });
    expect(Object.values(seenBy(table, "screen").guesses).sort((a, b) => a - b)).toEqual([0, 1]);
    expect(askOn(table).awards.map(({ person, points }) => [nameOf(table, person), points])).toEqual([[right, 10]]);
  });

  it("asks about everyone once, in one round, also about whoever comes in the middle of it", () => {
    const table = open(["أ", "ب", "ج"]);
    const seen: string[] = [];
    const playOne = () => {
      seen.push(aboutOn(table));
      for (const name of table.present) pick(table, name, 0);
      table.wait(1000);
      goOn(table);
    };
    playOne();
    table.join("د");
    playOne();
    playOne();
    expect(isOver(table)).toBe(false);
    playOne();
    expect(isOver(table)).toBe(true);
    expect(seen.sort()).toEqual(["أ", "ب", "ج", "د"]);
  });

  it("waits for the host to press what somebody without a phone says, once the guesses are in", () => {
    const table = open(["أ", "ب"], ["جدي"]);
    while (aboutOn(table) !== "جدي") {
      for (const name of ["أ", "ب"]) pick(table, name, 0);
      table.wait(1000);
      goOn(table);
    }
    const ids = table.game.people.map(({ id }) => id);
    const before = ids.map(table.earned);
    expect(tell(table, 2), "nobody has guessed yet").toBe("movedOn");
    pick(table, "أ", 2);
    pick(table, "ب", 0);
    table.wait(120_000);
    expect(seenBy(table, "أ")).toMatchObject({ isUntold: true, canTell: false, isRevealed: false });
    expect(seenBy(table, "host-phone")).toMatchObject({ canTell: true });
    expect(pick(table, "أ", 1)).not.toBeNull();
    expect(tell(table, 2, "أ")).toBe("notHost");
    expect(tell(table, 2)).toBeNull();
    expect(seenBy(table, "أ")).toMatchObject({ right: 2, isMineRight: true });
    expect(ids.map(table.earned)).toEqual([(before[0] ?? 0) + 10, before[1], before[2]]);
  });

  it("lets whoever was too slow say it late from their own phone, or the host ask about them again at the end", () => {
    const table = open(["أ", "ب", "ج"]);
    const about = aboutOn(table);
    table.wait(60_000);
    expect(seenBy(table, about)).toMatchObject({ isUntold: true, canTell: true });
    expect(tell(table, 0, about)).toBeNull();
    goOn(table);
    const second = askOn(table).id;
    const skipped = aboutOn(table);
    table.wait(60_000);
    expect(table.host({ type: "passTurn", ask: second })).toBeNull();
    const third = aboutOn(table);
    expect([about, skipped]).not.toContain(third);
    table.wait(60_000);
    expect(tell(table, 0, third)).toBeNull();
    goOn(table);
    expect(aboutOn(table), "the one whose question was passed").toBe(skipped);
    expect(askOn(table).id).not.toBe(second);
    expect(isOver(table)).toBe(false);
  });

  it("is played out loud with one phone, and the host presses the answer and then who guessed it", () => {
    const table = open([], ["جدي", "جدتي", "خالد"]);
    const { about, id } = matesOn(table);
    table.wait(300_000);
    expect(seenBy(table, "host-phone")).toMatchObject({ isAloud: true, isUntold: true, canTell: true, waiting: [] });
    expect(tell(table, 1)).toBeNull();
    const guest = table.game.people.find(person => person.id !== about)?.id ?? "";
    expect(table.host({ type: "award", person: guest, ask: id })).toBeNull();
    expect(table.earned(guest)).toBe(10);
    expect(table.points(), "two are still to be asked about").toEqual([0, 0, 0]);
  });

  it("keeps the points when it is cut, and goes on with whoever was not asked about yet", () => {
    const table = open(["أ", "ب", "ج"]);
    const seen: string[] = [];
    const guessAll = () => {
      seen.push(aboutOn(table));
      for (const name of ["أ", "ب", "ج"]) pick(table, name, 0);
      table.wait(1000);
    };
    guessAll();
    const { stage } = table.game;
    table.host({ type: "stopRound", round: stage?.id ?? "" });
    expect(table.points()).toEqual([0, 0, 0]);
    expect(table.view("أ").laps).toMatchObject([{ segment: "mates", waiting: [{}, {}] }]);

    expect(table.host({ type: "resume", segment: "mates" })).toBeNull();
    table.wait(askOn(table).opensAt - table.now);
    guessAll();
    expect(table.points()).toEqual([0, 0, 0]);
    goOn(table);
    guessAll();
    expect(seen.sort()).toEqual(["أ", "ب", "ج"]);
    expect(table.points()).toEqual([20, 20, 20]);
    goOn(table);
    expect(isOver(table)).toBe(true);
    const after = table.view("أ").stage;
    expect(Object.values(after?.kind === "round" ? after.gains : {})).toEqual([20, 20, 20]);
  });

  it("passes over whoever leaves, and needs two people", () => {
    const table = open(["أ", "ب", "ج"]);
    const about = aboutOn(table);
    table.act(about, { type: "leave" });
    expect(aboutOn(table)).not.toBe(about);
    expect(table.game.stage).toMatchObject({ total: 2 });

    const alone = setTable();
    alone.join("أ");
    alone.host({ type: "segment", segment: "mates" });
    expect(alone.host({ type: "startRound" })).toBe("needsTwoPlayers");
  });
});
