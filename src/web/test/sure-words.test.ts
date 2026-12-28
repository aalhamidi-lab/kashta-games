import { describe, expect, it } from "vitest";

import { CHOSEN_ALONE_MS, CHOSEN_MS, SURE_MS, type SurePoints } from "#game/index.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { sureWords } from "#web/stage/sure/sure-words.ts";
import { whoIsHowSure } from "#web/stage/sure/who-is-how-sure.ts";

const HOST = "host-phone";

const sureOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "sure") throw new Error("nobody is asked how sure they are");
  return ask;
};

const seenBy = (table: Table, device: string) => {
  const { stage, people, me } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "sure") throw new Error("no such question in view");
  return { ask: stage.ask, people, me, next: stage.queue[0] };
};

const say = (table: Table, device: string, points: SurePoints) =>
  table.act(device, { type: "sure", ask: sureOn(table).id, points, at: table.now });

const answer = (table: Table, device: string, isRight: boolean) => {
  const { id, right } = sureOn(table);
  const option = isRight ? (right ?? 0) : ((right ?? 0) + 1) % 4;
  return table.act(device, { type: "answer", ask: id, option, at: table.now });
};

const wordsOn = (table: Table, device: string, isAround = false) => {
  const { ask, people, me, next } = seenBy(table, device);
  return sureWords(ask, { people, me: isAround ? null : me, next });
};

describe("who is how sure", () => {
  it("puts everyone who plays with what they said, the least first, and leaves an empty place empty", () => {
    const table = setTable();
    table.join("نورة", "سعد", "خالد");
    openRound(table, "sure");
    say(table, "نورة", 20);
    say(table, "سعد", 20);
    expect(whoIsHowSure(seenBy(table, "خالد").ask, table.view("خالد").people).flatMap(({ who }) => who)).toEqual([]);
    table.wait(SURE_MS);
    const { ask, people } = seenBy(table, "خالد");
    const groups = whoIsHowSure(ask, people).map(({ points, who }) => [points, who.map(({ name }) => name)]);
    expect(groups).toEqual([
      [5, ["خالد"]],
      [10, []],
      [20, ["نورة", "سعد"]],
    ]);
  });
});

describe("the words after a question that people were more or less sure of", () => {
  it("tell each phone what is left in its hand, and everyone who was right", () => {
    const table = setTable();
    table.join("نورة", "سعد", "خالد", "منيرة");
    openRound(table, "sure");
    say(table, "نورة", 20);
    say(table, "سعد", 20);
    say(table, "خالد", 10);
    table.wait(SURE_MS + CHOSEN_MS);
    answer(table, "نورة", true);
    answer(table, "سعد", false);
    answer(table, "خالد", false);
    table.wait(32_000);
    const told = ["نورة", "سعد", "خالد", "منيرة", HOST].map(device => wordsOn(table, device));
    expect(told.map(({ title }) => title)).toEqual(["كفو عليك!", "ما صابت", "ما صابت", "فاتك السؤال", "انكشف الجواب"]);
    expect(told.map(({ detail }) => detail)).toEqual([
      "معك ٤٠ نقطة. اللي جابها صح: نورة",
      "خلصت نقاطك في الجولة، وتقدر تلعب بخمس من عندنا. اللي جابها صح: نورة",
      "معك ١٠ نقاط. اللي جابها صح: نورة",
      "معك ١٥ نقطة. اللي جابها صح: نورة",
      "اللي جابها صح: نورة",
    ]);
  });

  it("tell the host who was wrong on a phone of their own, and who said nothing", () => {
    const table = setTable();
    table.join("نورة", "سعد");
    openRound(table, "sure");
    const { ask, people, next } = seenBy(table, HOST);
    const [noura, saad] = people.map(({ id }) => id);
    const over = { ...ask, isRevealed: true, mine: null, awards: [], done: [noura ?? ""] };
    const titleOf = (player = "") => sureWords({ ...over, player }, { people, me: null, next }).title;
    expect([titleOf(noura), titleOf(saad)]).toEqual(["نورة: ما صابت", "سعد: بدون جواب"]);
  });

  it("call whoever played by name when one phone goes around, and then whoever is next", () => {
    const table = setTable();
    for (const name of ["جدي", "ريان"]) table.host({ type: "seat", name });
    openRound(table, "sure");
    const playerNow = () => table.game.people.find(({ id }) => id === sureOn(table).player)?.name ?? "";
    const first = playerNow();
    const second = first === "جدي" ? "ريان" : "جدي";
    say(table, HOST, 10);
    table.wait(CHOSEN_ALONE_MS);
    answer(table, HOST, true);
    expect(wordsOn(table, HOST, true)).toMatchObject({ title: `${first}: صح عليك!`, detail: `الدور الجاي: ${second}` });

    table.host({ type: "next", ask: sureOn(table).id });
    table.wait(60_000);
    expect(playerNow()).toBe(second);
    expect(wordsOn(table, HOST, true)).toMatchObject({
      title: `${second}: بدون جواب`,
      detail: "خلصت الأدوار، باقي النتائج",
    });
  });
});
