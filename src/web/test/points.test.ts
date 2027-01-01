import { describe, expect, it } from "vitest";

import { isScored, SEGMENTS, type Segment } from "#game/index.ts";
import { askOn, openRound, rightLetters, setTable, type Table } from "#game/test/table.ts";
import { eveningScoring, scoringFor } from "#web/copy/points.ts";
import { endWords } from "#web/stage/results/round-words.ts";
import { swingNote, swingText } from "#web/stage/sure/swing-words.ts";
import { verdictWords } from "#web/stage/verdict-words.ts";

const SAYS_ITS_WORTH: Segment[] = ["word", "prophet"];

const roundIn = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round") throw new Error("no round in view");
  return stage;
};

const landFor = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "land") throw new Error("no place on stage");
  return { type: "arrange", ask: ask.id, order: rightLetters(ask) } as const;
};

// what: one question of «من الرابح الأكبر؟», where the player is right or not after choosing so many points.
const answerSure = (table: Table, name: string, points: 5 | 10 | 20, isRight: boolean) => {
  const ask = askOn(table);
  if (ask.kind !== "sure") throw new Error("no such question on stage");
  table.act(name, { type: "sure", ask: ask.id, points, at: table.now });
  table.host({ type: "reveal", ask: ask.id });
  table.wait(3000);
  const out = askOn(table);
  if (out.kind !== "sure" || out.right === null) throw new Error("the question is not out");
  const option = isRight ? out.right : (out.right + 1) % out.options.length;
  table.act(name, { type: "answer", ask: ask.id, option, at: table.now });
  table.host({ type: "reveal", ask: ask.id });
  table.wait(3000);
};

describe("where points come from", () => {
  it.each(SEGMENTS)("is told before %s, if it has any", segment => {
    for (const isSolo of [false, true]) {
      const { rules } = eveningScoring(segment, isSolo);
      expect(rules.length > 0).toBe(isScored(segment));
      expect(new Set(rules.map(({ text }) => text)).size).toBe(rules.length);
    }
  });

  it("stays in sight during play, except where the screen says what an answer is worth right now", () => {
    const silent = SEGMENTS.filter(segment => isScored(segment) && eveningScoring(segment, false).brief === "");
    expect(new Set(silent)).toEqual(new Set(SAYS_ITS_WORTH));
  });

  it("is ten for the first and nothing for the rest when the answers are said out loud", () => {
    const table = setTable();
    table.host({ type: "seat", name: "جدي" });
    table.host({ type: "seat", name: "جدتي" });
    expect(scoringFor("land", table.view("host-phone")).rules.map(({ points }) => points)).toEqual(["١٠"]);
    expect(scoringFor("poll", table.view("host-phone")).rules).toHaveLength(1);
  });
});

describe("whoever gets less than they expected", () => {
  it("is told who was first", () => {
    const table = setTable();
    table.join("نورة", "سعد");
    openRound(table, "land");
    const answer = landFor(table);
    table.act("سعد", { ...answer, at: table.now });
    table.act("نورة", { ...answer, at: table.now + 1 });
    table.wait(3000);
    const { ask } = roundIn(table, "نورة");
    if (ask.kind !== "land") throw new Error("no place in view");
    const { people, me } = table.view("نورة");
    const words = verdictWords(ask, { people, me, segment: "land", isSolo: false });
    expect(words).toEqual({ mood: "cheer", title: "صح، وسبقك واحد", detail: "الأول سعد، وله ١٠ نقاط" });
  });

  it("sees what was won and lost in a round that may cost points", () => {
    const table = setTable();
    table.join("نورة");
    openRound(table, "sure");
    answerSure(table, "نورة", 10, true);
    table.host({ type: "next", ask: askOn(table).id });
    table.wait(1200);
    answerSure(table, "نورة", 20, false);
    table.host({ type: "next", ask: askOn(table).id });
    table.wait(1200);
    answerSure(table, "نورة", 5, false);
    table.host({ type: "next", ask: askOn(table).id });
    const view = table.view("نورة");
    const round = roundIn(table, "نورة");
    const me = view.me ?? "";
    expect(round.gains[me]).toBe(5);
    expect(swingText(round, me)).toBe("كسب ١٠ وخسر ٢٥");
    expect(endWords(view, round, false).detail).toBe("المركز الأول في الجولة: بقي معه ٥ نقاط");
    expect(swingNote(round)).toContain("كل واحد بدأ الجولة ومعه ٢٠");
  });

  it("does not read that a guest without a phone started with twenty", () => {
    const table = setTable();
    table.join("سعد", "نورة");
    table.host({ type: "seat", name: "جدتي" });
    openRound(table, "sure");
    answerSure(table, "نورة", 10, true);
    const guest = table.view("host-phone").people.find(({ name }) => name === "جدتي")?.id ?? "";
    table.host({ type: "award", person: guest, ask: askOn(table).id });
    const round = roundIn(table, "نورة");
    expect(round.gains[guest]).toBe(10);
    expect(swingText(round, guest)).toBe("جاوب بدون جوال، وبدأ من صفر");
    expect(swingNote(round)).toContain("اللي لعب من جواله بدأ الجولة ومعه ٢٠");
  });
});

describe("points that the host gives by hand", () => {
  it("are what the screen says that the answer is worth", () => {
    for (const segment of ["word", "prophet"] as const) {
      const table = setTable();
      table.join("سعد", "نورة");
      table.host({ type: "seat", name: "جدتي" });
      openRound(table, segment);
      table.wait(25_000);
      const { ask } = roundIn(table, "نورة");
      if (!("worth" in ask)) throw new Error("no worth on the screen");
      expect(ask.worth).toBeLessThan(10);
      const guest = table.view("host-phone").people.find(({ name }) => name === "جدتي")?.id ?? "";
      table.host({ type: "award", person: guest, ask: ask.id });
      expect(roundIn(table, "نورة").gains[guest]).toBe(ask.worth);
    }
  });
});
