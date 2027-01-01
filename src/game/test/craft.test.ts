import { describe, expect, it } from "vitest";

import { hasNumberWord } from "#game/number-words.ts";
import { dialOn, phoneOf, sketchOn } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

type Craft = "sketch" | "dial";

const begin = (segment: Craft, ...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment });
  return { table, refusal: table.host({ type: "startRound" }) };
};

const turnOn = (table: Table) => {
  const { stage } = table.game;
  if (stage?.kind === "sketch") return { game: stage.id, no: stage.no, step: stage.step, person: stage.artist };
  const { id: game, no, step, giver: person } = dialOn(table);
  return { game, no, step, person };
};

const takeTurn = (table: Table) => {
  const { game, no, person } = turnOn(table);
  return table.act(phoneOf(table, person), { type: "takeTurn", game, no });
};

const push = (table: Table) => {
  const { game, no, step } = turnOn(table);
  return table.host({ type: "push", game, step: `${step}${no}` });
};

const othersOn = (table: Table) => {
  const { person } = turnOn(table);
  return table.game.people.filter(({ id }) => id !== person).map(({ id }) => id);
};

const guess = (table: Table, person: string, text: string) => {
  const { game, no } = turnOn(table);
  return table.act(phoneOf(table, person), { type: "guessSketch", game, no, person, text, at: table.now });
};

const wordOn = (table: Table) => sketchOn(table).card?.word ?? "";

const hint = (table: Table, text: string) => {
  const { game, no, person } = turnOn(table);
  return table.act(phoneOf(table, person), { type: "giveHint", game, no, text });
};

const aim = (table: Table, person: string, place: number, isFinal = true) => {
  const { game, no } = turnOn(table);
  return table.act(phoneOf(table, person), { type: "aim", game, no, person, place, isFinal });
};

describe.each(["sketch", "dial"] as const)("a round of %s", segment => {
  it("needs three people", () => {
    expect(begin(segment, "أ", "ب").refusal).toBe("needsThreePlayers");
  });

  it("gives everyone one turn, and only whoever has it may start it", () => {
    const { table } = begin(segment, "أ", "ب", "ج");
    const had = [1, 2, 3].map(() => {
      const { game, no, person } = turnOn(table);
      const [other = ""] = othersOn(table);
      expect(table.act(phoneOf(table, other), { type: "takeTurn", game, no })).not.toBeNull();
      expect(takeTurn(table)).toBeNull();
      if (segment === "dial") hint(table, "قطو");
      push(table);
      push(table);
      return person;
    });
    expect(new Set(had).size).toBe(3);
    expect(turnOn(table).step).toBe("over");
  });
});

describe("«ارسمها!»", () => {
  const drawing = (...names: string[]) => {
    const { table } = begin("sketch", ...names);
    takeTurn(table);
    return table;
  };

  it("shows the word to nobody but whoever draws, not even to the host", () => {
    const table = drawing("أ", "ب", "ج");
    const { person } = turnOn(table);
    expect(table.view(phoneOf(table, person)).stage).toMatchObject({ word: wordOn(table), isDrawing: true });
    for (const device of [...othersOn(table).map(id => phoneOf(table, id)), "host-phone", "stranger"]) {
      expect(JSON.stringify(table.view(device))).not.toContain(`"word":"`);
      expect(table.view(device).stage).toMatchObject({ word: null, isDrawing: false });
    }
  });

  it("pays by the order in which they knew it, and whoever drew it for each of them up to nine", () => {
    const table = drawing("أ", "ب", "ج", "د", "هـ", "و");
    const { person } = turnOn(table);
    const others = othersOn(table);
    for (const other of others) {
      expect(guess(table, other, wordOn(table))).toBeNull();
      table.wait(300);
    }
    expect(sketchOn(table).step).toBe("shown");
    expect([person, ...others].map(table.earned)).toEqual([9, 10, 8, 6, 5, 5]);
  });

  it("puts a wrong guess before everyone, and keeps the word itself out of it", () => {
    const table = drawing("أ", "ب", "ج");
    const [first = "", second = ""] = othersOn(table);
    expect(guess(table, first, "شي ثاني")).toBeNull();
    expect(guess(table, first, `${wordOn(table)} كبير`)).toBe("nearlyIt");
    expect(sketchOn(table).tries.map(({ text }) => text)).toEqual(["شي ثاني"]);
    expect(guess(table, turnOn(table).person, wordOn(table))).toBe("movedOn");
    guess(table, second, wordOn(table));
    expect(guess(table, second, wordOn(table))).toBe("alreadyAnswered");
    expect(table.view(phoneOf(table, first)).stage).toMatchObject({ found: [second], word: null });
  });

  it("changes the word once, on a new paper, and not after somebody knew it", () => {
    const table = drawing("أ", "ب", "ج");
    const { game, no, person } = turnOn(table);
    const change = () => table.act(phoneOf(table, person), { type: "changeCard", game, no });
    const { paper } = sketchOn(table);
    expect(change()).toBeNull();
    expect(sketchOn(table).paper).not.toBe(paper);
    expect(change()).toBe("movedOn");
  });

  it("ends with the clock, and pays nothing for a drawing that nobody knew", () => {
    const table = drawing("أ", "ب", "ج");
    table.sleep(83_000);
    expect(sketchOn(table).step).toBe("shown");
    expect(table.game.people.map(({ id }) => table.earned(id))).toEqual([0, 0, 0]);
  });

  it("holds the clock around one phone while the name of whoever knew it is looked for", () => {
    const table = setTable();
    table.seat("أ", "ب", "ج");
    table.host({ type: "segment", segment: "sketch" });
    table.host({ type: "startRound" });
    const { game, no, person } = turnOn(table);
    const naming = (isNaming: boolean) => table.host({ type: "nameSketch", game, no, isNaming });
    expect(naming(true)).toBe("late");
    table.host({ type: "takeTurn", game, no });
    table.wait(77_000);
    expect(naming(true)).toBeNull();
    table.wait(60_000);
    expect(sketchOn(table)).toMatchObject({ step: "drawing", endsAt: null, left: 3000 });
    expect(naming(false)).toBeNull();
    expect(sketchOn(table)).toMatchObject({ endsAt: table.now + 3000, left: null });
    expect(naming(true)).toBeNull();
    table.wait(60_000);
    const [knower = ""] = othersOn(table);
    expect(table.host({ type: "knewSketch", game, no, person: knower })).toBeNull();
    expect([knower, person].map(table.earned)).toEqual([10, 3]);
  });

  it("does not let one of many phones stop the clock", () => {
    const table = drawing("أ", "ب", "ج");
    const { game, no, person } = turnOn(table);
    const hold = { type: "nameSketch", game, no, isNaming: true } as const;
    expect(table.act(phoneOf(table, person), hold)).not.toBeNull();
    expect(sketchOn(table).endsAt).not.toBeNull();
  });
});

describe("«قرّبت!»", () => {
  const hinting = (...names: string[]) => {
    const { table } = begin("dial", ...names);
    takeTurn(table);
    return table;
  };

  it("shows the star to nobody but whoever gives the word, until it is out", () => {
    const table = hinting("أ", "ب", "ج");
    const { person } = turnOn(table);
    const [first = "", second = ""] = othersOn(table);
    const { target } = dialOn(table);
    expect(table.view(phoneOf(table, person)).stage).toMatchObject({ target, isGiving: true });
    hint(table, "قطو");
    aim(table, first, 10);
    for (const device of [phoneOf(table, first), phoneOf(table, second), "host-phone", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({ target: null, aims: {} });
    }
    aim(table, second, 20);
    expect(table.view("stranger").stage).toMatchObject({ target, aims: { [first]: 10, [second]: 20 } });
  });

  it("refuses a number and the ends themselves", () => {
    const table = hinting("أ", "ب", "ج");
    expect(hint(table, "٧٠")).toBe("hintHasNumber");
    expect(hint(table, "70")).toBe("hintHasNumber");
    expect(hint(table, "تسعين بالمية")).toBe("hintHasNumber");
    const teens =
      "احدعش اثنعش ثلطعش أربعتعش خمسطعش خمستعش خَمسطعشر ستطعش سبعتعش ثمنتعش تسعتعش اثنعشر ثلاثعشر خمسعشر ثنعش خمستاشر خمسطاعش اثناعش عشر".split(
        " "
      );
    expect(teens.filter(teen => hint(table, teen) !== "hintHasNumber")).toEqual([]);
    for (const word of ["انتعش", "منتعش", "يرتعش", "عطش", "مباشر", "معشر", "عشا"])
      expect(hasNumberWord(word)).toBe(false);
    expect(hint(table, "مستشفيات الرياض القديمة")).toBe("hintTooLong");
    expect(hint(table, dialOn(table).ends?.from ?? "")).toBe("hintHasEnd");
    expect(dialOn(table).step).toBe("hinting");
  });

  it("pays by how near they came, and whoever gave the word for each who came near", () => {
    const table = hinting("أ", "ب", "ج", "د", "هـ");
    const { person } = turnOn(table);
    const { target } = dialOn(table);
    const way = target > 50 ? -1 : 1;
    hint(table, "قطو");
    const others = othersOn(table);
    const places = [0, 10, 18, 30].map(off => target + off * way);
    others.forEach((other, at) => aim(table, other, places[at] ?? 0));
    expect(dialOn(table).step).toBe("shown");
    expect([person, ...others].map(table.earned)).toEqual([9, 10, 6, 3, 0]);
  });

  it("counts a needle that was moved and not fixed when the time runs out", () => {
    const table = hinting("أ", "ب", "ج");
    const { target } = dialOn(table);
    const [first = "", second = ""] = othersOn(table);
    hint(table, "قطو");
    aim(table, first, target, false);
    table.sleep(60_000);
    expect(dialOn(table).step).toBe("shown");
    expect([first, second].map(table.earned)).toEqual([10, 0]);
  });
});
