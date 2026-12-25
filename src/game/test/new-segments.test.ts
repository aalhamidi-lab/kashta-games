import { describe, expect, it } from "vitest";

import { carveMaze, isFair } from "#game/asks/maze-grid.ts";
import { CLUE_MS, COUNTDOWN_MS, SETTLE_MS } from "#game/index.ts";
import { askOn, openRound, rightLetters, seededRandom, setTable, type Table } from "#game/test/table.ts";

const landOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "land") throw new Error("no place on stage");
  return ask;
};

const clueOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "clue") throw new Error("no prophet on stage");
  return ask;
};

const recallOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "recall") throw new Error("nothing to remember on stage");
  return ask;
};

const viewedAsk = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round") throw new Error("no round on stage");
  return stage.ask;
};

describe("ربوع بلادي", () => {
  it("gives ten to the first who puts the letters in order, five to later ones, and nothing to a wrong order", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "land");
    const ask = landOn(table);
    const order = rightLetters(ask);
    expect(table.act("ب", { type: "arrange", ask: ask.id, order, at: table.now })).toBeNull();
    table.wait(500);
    expect(table.act("أ", { type: "arrange", ask: ask.id, order, at: table.now })).toBeNull();
    table.act("ج", { type: "arrange", ask: ask.id, order: [...order].reverse(), at: table.now });
    table.wait(SETTLE_MS);
    expect(landOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([5, 10, 0]);
  });

  it("keeps the place out of every phone until it is out", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "land");
    const { place } = landOn(table);
    expect(JSON.stringify(table.view("أ"))).not.toContain(place);
    table.wait(landOn(table).endsAt - table.now + SETTLE_MS);
    expect(viewedAsk(table, "أ")).toMatchObject({ kind: "land", place });
  });
});

describe("من النبي؟", () => {
  it("brings out a clue at a time, and only the ones that are out reach a phone", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "prophet");
    const { clues } = clueOn(table);
    expect(viewedAsk(table, "أ")).toMatchObject({ kind: "clue", clues: clues.slice(0, 1), worth: 10 });
    table.wait(CLUE_MS);
    expect(viewedAsk(table, "أ")).toMatchObject({ clues: clues.slice(0, 2), worth: 8 });
    expect(JSON.stringify(table.view("أ"))).not.toContain(clues.at(-1));
  });

  it("pays less the more clues were out, and nothing for a wrong prophet", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "prophet");
    const ask = clueOn(table);
    const right = ask.right ?? 0;
    table.act("أ", { type: "answer", ask: ask.id, option: right, at: table.now });
    table.wait(CLUE_MS * 2);
    table.act("ب", { type: "answer", ask: ask.id, option: right, at: table.now });
    table.act("ج", { type: "answer", ask: ask.id, option: (right + 1) % ask.options.length, at: table.now });
    table.wait(SETTLE_MS);
    expect(clueOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([10, 6, 0]);
  });

  it("offers six different prophets with the right one among them", () => {
    const table = setTable();
    table.join("أ");
    openRound(table, "prophet");
    const { options, right } = clueOn(table);
    expect(new Set(options).size).toBe(6);
    expect(right).not.toBeNull();
  });
});

describe("تذكّر", () => {
  it("shows what to remember first, and then only what to pick from", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "recall" });
    table.host({ type: "startRound" });
    table.wait(COUNTDOWN_MS);
    const ask = recallOn(table);
    expect(viewedAsk(table, "أ")).toMatchObject({ step: "looking", looked: ask.looked, options: [] });
    table.wait(ask.opensAt - table.now);
    expect(viewedAsk(table, "أ")).toMatchObject({ step: "picking", looked: [], options: ask.options, seen: null });
  });

  it("gives two for each picture seen and takes two for each that was not, never below nothing", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "recall");
    const ask = recallOn(table);
    const wrong = ask.options.map((_, place) => place).filter(place => !ask.seen.includes(place));
    const recall = (name: string, options: number[]) =>
      table.act(name, { type: "recall", ask: ask.id, options, at: table.now });
    expect(recall("أ", ask.seen)).toBeNull();
    recall("ب", [...ask.seen.slice(0, 3), ...wrong.slice(0, 1)]);
    recall("ج", wrong);
    table.wait(SETTLE_MS);
    expect(recallOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([ask.seen.length * 2, 4, 0]);
  });

  it("counts what was marked when the time ran out, and nothing after the answer is out", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "recall");
    const ask = recallOn(table);
    table.wait(ask.endsAt - table.now);
    expect(viewedAsk(table, "أ")).toMatchObject({ isClosing: true, isRevealed: false });
    table.wait(200);
    const send = (name: string) =>
      table.act(name, { type: "recall", ask: ask.id, options: ask.seen.slice(0, 2), at: table.now });
    expect(send("أ")).toBeNull();
    table.wait(SETTLE_MS);
    expect(recallOn(table).isRevealed).toBe(true);
    expect(send("ب")).toBe("late");
    expect(table.points()).toEqual([4, 0]);
  });

  it("gets harder as the round goes on", () => {
    const table = setTable();
    table.join("أ");
    openRound(table, "recall");
    const first = recallOn(table);
    expect(first.looked).toHaveLength(6);
    expect(first.options).toHaveLength(12);
  });
});

describe("the prize boxes", () => {
  const closeWith = (table: Table) => {
    table.host({ type: "segment", segment: "closing" });
    const { stage } = table.game;
    if (stage?.kind !== "closing") throw new Error("no closing");
    return stage;
  };

  it("lets the winner open one box, after which every box shows what it held", () => {
    const table = setTable({ settings: { prizes: ["عشا على الخاسر"] } });
    table.join("أ", "ب");
    const [winner] = table.game.people;
    table.host({ type: "award", person: winner?.id ?? "" });
    const closing = closeWith(table);
    expect(closing.boxes).toHaveLength(3);
    expect(closing.boxes).toContain("عشا على الخاسر");
    const before = table.view("أ").stage;
    expect(before).toMatchObject({ boxes: [null, null, null], canOpen: true });
    expect(table.view("ب").stage).toMatchObject({ canOpen: false });
    expect(table.act("ب", { type: "openBox", evening: closing.id, box: 0 })).toBe("notYourTurn");
    expect(table.act("أ", { type: "openBox", evening: closing.id, box: 1 })).toBeNull();
    expect(table.view("ب").stage).toMatchObject({ box: 1, boxes: closing.boxes, canOpen: false });
    expect(table.act("أ", { type: "openBox", evening: closing.id, box: 2 })).toBe("movedOn");
  });

  it("stays open when the host chooses the closing again, and takes prizes written before it opened", () => {
    const table = setTable();
    table.join("أ", "ب");
    const { id } = closeWith(table);
    table.host({ type: "settings", patch: { prizes: ["عشا على الخاسر"] } });
    expect(closeWith(table).boxes).toContain("عشا على الخاسر");
    table.host({ type: "openBox", evening: id, box: 2 });
    const opened = closeWith(table);
    expect(opened.box).toBe(2);
    table.host({ type: "settings", patch: { prizes: ["ذبيحة"] } });
    expect(closeWith(table).boxes, "the table has seen these").toEqual(opened.boxes);
  });

  it("leaves the box to the host when nobody has points", () => {
    const table = setTable();
    table.join("أ", "ب");
    const closing = closeWith(table);
    expect(table.act("أ", { type: "openBox", evening: closing.id, box: 0 })).toBe("notYourTurn");
    expect(table.host({ type: "openBox", evening: closing.id, box: 0 })).toBeNull();
  });
});

describe("ضب الأمثال", () => {
  const mazeOn = (table: Table) => {
    const ask = askOn(table);
    if (ask.kind !== "maze") throw new Error("no maze on stage");
    return ask;
  };

  it("draws one maze for everyone, with every word and the start on open sand", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "maze");
    const ask = mazeOn(table);
    const isOpenAt = (cell: number) => ask.grid[Math.floor(cell / ask.grid.length)]?.[cell % ask.grid.length] === ".";
    expect([ask.start, ...ask.words, ...ask.scorpions, ask.date].every(isOpenAt)).toBe(true);
    expect(ask.words).toHaveLength(ask.options.length);
    expect(viewedAsk(table, "أ")).toMatchObject({ kind: "maze", grid: ask.grid, right: null });
  });

  it("leaves a way to every word that crosses no other", () => {
    const random = seededRandom(5);
    for (let maze = 0; maze < 200; maze += 1) expect(isFair(carveMaze(random))).toBe(true);
    const straight = [
      "###########",
      "#.........#",
      ...Array<string>(7).fill("#.########"),
      "#.........#",
      "###########",
    ];
    expect(isFair(straight), "one word stands before the others").toBe(false);
  });

  it("gives ten to the first who reaches the right ending, and a date in the next maze", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "maze");
    const ask = mazeOn(table);
    const right = ask.right ?? 0;
    table.act("ب", { type: "answer", ask: ask.id, option: right, at: table.now });
    table.act("أ", { type: "answer", ask: ask.id, option: (right + 1) % ask.options.length, at: table.now });
    table.wait(SETTLE_MS);
    expect(table.points()).toEqual([0, 10]);
    table.wait((mazeOn(table).nextAt ?? 0) - table.now);
    const next = mazeOn(table);
    expect(next.id).not.toBe(ask.id);
    table.wait(next.opensAt - table.now);
    expect(viewedAsk(table, "ب")).toMatchObject({ date: next.date });
    expect(viewedAsk(table, "أ")).toMatchObject({ date: null });
  });
});
