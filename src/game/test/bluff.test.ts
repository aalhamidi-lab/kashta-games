import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { saysSame } from "#game/alike.ts";
import { isNearTruth } from "#game/bluff.ts";
import { BLUFF_ANSWERS, SETTLE_MS, WRITE_SECONDS } from "#game/index.ts";
import { bluffOn, phoneOf } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const beginWith = (seed: number, ...names: string[]) => {
  const table = setTable({ seed });
  table.join(...names);
  table.host({ type: "segment", segment: "bluff" });
  const refusal = table.host({ type: "startRound" });
  return { table, refusal };
};

const begin = (...names: string[]) => beginWith(7, ...names);

const idOf = (table: Table, name: string) => table.game.people.find(person => person.name === name)?.id ?? "";

const write = (table: Table, name: string, text: string) => {
  const { id: game, no } = bluffOn(table);
  const person = idOf(table, name);
  return table.act(phoneOf(table, person), { type: "writeLie", game, no, person, text });
};

const push = (table: Table) => {
  const { id: game, step, no } = bluffOn(table);
  return table.host({ type: "push", game, step: `${step}${no}` });
};

const answerWith = (table: Table, text: string) => bluffOn(table).answers.find(one => one.text === text)?.id ?? "";
const truthOn = (table: Table) => answerWith(table, bluffOn(table).question.answer);

const choose = (table: Table, name: string, answer: string) => {
  const person = idOf(table, name);
  return table.act(phoneOf(table, person), { type: "pickAnswer", game: bluffOn(table).id, person, answer });
};

const written = () => {
  const { table } = begin("أ", "ب", "ج");
  write(table, "أ", "كذبة أولى");
  write(table, "ب", "كذبة ثانية");
  write(table, "ج", "كذبة ثالثة");
  return table;
};

describe("«مشّها عليهم!»", () => {
  it("needs three people", () => {
    expect(begin("أ", "ب").refusal).toBe("needsThreePlayers");
  });

  it("refuses the truth, rude words, and somebody else's phone", () => {
    const { table } = begin("أ", "ب", "ج");
    const { id: game, no, question } = bluffOn(table);
    expect(write(table, "أ", question.answer)).toBe("sameAsTruth");
    for (const text of ["يا قحبة", "زق", "Fuck", "f u c k"]) expect(write(table, "أ", text)).toBe("notNice");
    expect(table.act("أ", { type: "writeLie", game, no, person: idOf(table, "ب"), text: "شي" })).toBe("notYourTurn");
    expect(write(table, "أ", "شي ثاني")).toBeNull();
  });

  it("shows the answers to a host first, and to everyone once the host has read them", () => {
    const table = written();
    expect(bluffOn(table).step).toBe("checking");
    expect(table.view("host-phone").stage).toMatchObject({ answers: { length: BLUFF_ANSWERS } });
    expect(table.view("أ").stage).toMatchObject({ answers: [] });
    push(table);
    expect(table.view("أ").stage).toMatchObject({ step: "choosing", answers: { length: BLUFF_ANSWERS } });
  });

  it("tells no phone who wrote what, nor what is true, before everyone has chosen", () => {
    const table = written();
    push(table);
    const { question } = bluffOn(table);
    for (const device of ["أ", "host-phone", "stranger"]) {
      const view = table.view(device).stage;
      expect(view).toMatchObject({ found: [], reference: "" });
      expect(JSON.stringify(view)).not.toMatch(/authors|"true"|"ours"/);
      expect(JSON.stringify(view)).not.toContain(question.reference);
    }
    expect(table.view("أ").stage).toMatchObject({ own: { [idOf(table, "أ")]: answerWith(table, "كذبة أولى") } });
  });

  it("pays for the truth, and for everyone who was fooled", () => {
    const table = written();
    push(table);
    const lie = answerWith(table, "كذبة أولى");
    expect(choose(table, "أ", lie)).toBe("ownAnswer");
    choose(table, "أ", truthOn(table));
    choose(table, "ب", lie);
    expect(choose(table, "ب", truthOn(table))).toBe("alreadyAnswered");
    choose(table, "ج", lie);
    expect(bluffOn(table).step).toBe("shown");
    expect(table.points()).toEqual([11, 0, 0]);
  });

  it("pays whoever chose the truth and forgot the button", () => {
    const table = written();
    push(table);
    const person = idOf(table, "أ");
    const { id: game } = bluffOn(table);
    expect(table.act("ب", { type: "lean", game, person, choice: truthOn(table) })).toBe("notYourTurn");
    expect(table.act("أ", { type: "lean", game, person, choice: truthOn(table) })).toBeNull();
    push(table);
    expect(table.points()).toEqual([5, 0, 0]);
  });

  it("puts two of the same up once, and both are paid for it", () => {
    const { table } = begin("أ", "ب", "ج");
    write(table, "أ", "الكذبة");
    write(table, "ب", "كذبه");
    write(table, "ج", "غيرها");
    expect(bluffOn(table).answers.filter(({ kind }) => kind === "lie")).toHaveLength(2);
    push(table);
    choose(table, "ج", answerWith(table, "الكذبة"));
    choose(table, "أ", answerWith(table, "غيرها"));
    choose(table, "ب", answerWith(table, "غيرها"));
    expect(table.points()).toEqual([3, 3, 6]);
  });

  it("makes one answer of three that say the same in other words, and tells only those who wrote it", () => {
    const { table } = begin("أ", "ب", "ج", "د", "هـ");
    const { question } = bluffOn(table);
    write(table, "أ", "حوت كبير");
    write(table, "ب", "حيتان");
    write(table, "ج", "الحوت");
    write(table, "د", "مظلات");
    write(table, "هـ", "مظله");
    push(table);
    const lies = bluffOn(table).answers.filter(({ kind }) => kind === "lie");
    const told = lies.map(({ text, authors }) => `${text} ${authors.length}`);
    expect(new Set(told), question.text).toEqual(new Set(["حيتان 3", "مظلات 2"]));
    expect(table.view("أ").stage).toMatchObject({ shared: [idOf(table, "أ")] });
    expect(table.view("stranger").stage).toMatchObject({ shared: [] });
    expect(choose(table, "ب", answerWith(table, "حيتان"))).toBe("ownAnswer");
    for (const name of ["د", "هـ"]) choose(table, name, answerWith(table, "حيتان"));
    push(table);
    expect(table.points()).toEqual([6, 6, 6, 0, 0]);
  });

  it("never leaves the truth almost alone, even when everyone wrote the same number of days", () => {
    const asked = new Set<string>();
    for (let seed = 1; seed < 400; seed += 1) {
      const { table } = beginWith(seed, "أ", "ب", "ج");
      asked.add(bluffOn(table).question.id);
      for (const [name, text] of [
        ["أ", "١٠ أيام"],
        ["ب", "عشر ايام"],
        ["ج", "عشرة ايام"],
      ] as const) {
        write(table, name, text);
      }
      push(table);
      expect(bluffOn(table).answers, bluffOn(table).question.text).toHaveLength(BLUFF_ANSWERS);
    }
    expect(asked.size).toBe(bundledBank.bluffs.length);
  });

  it("adds no answer of its own that says what somebody wrote", () => {
    for (let seed = 1; seed < 40; seed += 1) {
      const { table } = beginWith(seed, "أ", "ب", "ج");
      const { question } = bluffOn(table);
      const [decoy = ""] = question.decoys;
      expect(write(table, "أ", `${decoy} كبير`), question.text).toBeNull();
      push(table);
      const like = bluffOn(table).answers.filter(({ text }) => saysSame(text, decoy));
      expect(like, question.text).toMatchObject([{ kind: "lie" }]);
    }
  });

  it("fills up with answers of its own when few have written", () => {
    const { table } = begin("أ", "ب", "ج");
    write(table, "أ", "كذبة");
    table.wait(WRITE_SECONDS * 1000 + SETTLE_MS);
    const kinds = bluffOn(table).answers.map(({ kind }) => kind);
    expect([...kinds].sort()).toEqual(["lie", "ours", "ours", "true"]);
  });

  it("lets a host take an answer away, and put it back, until everyone sees them", () => {
    const table = written();
    const { id: game } = bluffOn(table);
    const [first, second] = ["كذبة أولى", "كذبة ثانية"].map(text => answerWith(table, text));
    const drop = (answer = "") => table.host({ type: "dropAnswer", game, answer });
    drop(first);
    drop(second);
    drop(first);
    expect(table.view("host-phone").stage).toMatchObject({ dropped: [second] });
    expect(table.view("أ").stage).toMatchObject({ dropped: [] });
    expect(table.act("أ", { type: "dropAnswer", game, answer: truthOn(table) })).toBe("notHost");
    push(table);
    const texts = bluffOn(table).answers.map(({ text }) => text);
    expect(texts).toHaveLength(BLUFF_ANSWERS);
    expect(texts).toContain("كذبة أولى");
    expect(texts).not.toContain("كذبة ثانية");
    expect(drop(first)).toBe("movedOn");
  });

  it("asks something else when the host takes the truth away, so that nobody learns it from that", () => {
    const table = written();
    const { id: game, question } = bluffOn(table);
    table.host({ type: "dropAnswer", game, answer: truthOn(table) });
    push(table);
    expect(bluffOn(table)).toMatchObject({ step: "writing", no: 1, isSwapped: true, lies: {}, dropped: [] });
    expect(bluffOn(table).question.id).not.toBe(question.id);
  });

  it.each([
    ["f-d42c6580", "38 دقيقة"],
    ["f-d42c6580", "٣٨"],
    ["f-1317b10d", "مكعب"],
    ["f-2c0ced2b", "البصمات"],
    ["f-78beb8db", "جوال"],
    ["f-587025a9", "درب التبانة"],
    ["f-eb769ae7", "الخبز"],
    ["f-a9067b92", "جبنة"],
    ["f-7568be31", "دكتور أسنان"],
    ["f-9508ee51", "الإشارات"],
    ["f-0ffeb86b", "البرتقال الأحمر"],
  ])("knows that in %s «%s» says the truth", (id, text) => {
    const question = bundledBank.bluffs.find(one => one.id === id);
    expect(question && isNearTruth(text, question)).toBe(true);
  });

  it("lets a lie be only a little like the truth, and never adds a true one of its own", () => {
    const dolphin = bundledBank.bluffs.find(one => one.id === "f-c42076b4");
    expect(dolphin && isNearTruth("صوت ضحكة", dolphin)).toBe(false);
    for (const question of bundledBank.bluffs) {
      const near = question.decoys.filter(text => isNearTruth(text, question));
      expect(near, question.text).toEqual([]);
    }
  });

  it("goes on for three questions, and waits for nobody who has left", () => {
    const table = written();
    push(table);
    choose(table, "أ", truthOn(table));
    choose(table, "ب", truthOn(table));
    table.act("ج", { type: "leave" });
    expect(bluffOn(table).step).toBe("shown");
    push(table);
    expect(bluffOn(table).step).toBe("over");
  });

  it("has no clock around one phone", () => {
    const { table } = begin("أ", "ب", "ج");
    expect(bluffOn(table).endsAt).not.toBeNull();
    table.host({ type: "stopRound", round: bluffOn(table).id });
    table.seat("جدتي");
    table.host({ type: "startRound" });
    expect(bluffOn(table).endsAt).toBeNull();
    expect(write(table, "جدتي", "كذبة الجدة")).toBeNull();
  });

  it("has a source for every fact", () => {
    expect(bundledBank.bluffs.length).toBeGreaterThan(35);
    for (const { reference } of bundledBank.bluffs) expect(reference).not.toBe("");
  });
});
