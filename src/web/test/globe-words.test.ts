import { describe, expect, it } from "vitest";

import { COUNTRIES } from "#content/countries.ts";
import { HANDOVER_MS, SETTLE_MS } from "#game/index.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { globeWords } from "#web/stage/globe/globe-words.ts";

const HOST = "host-phone";

const globeOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "globe") throw new Error("no globe on stage");
  return ask;
};

const press = (table: Table, device: string, country: string) =>
  table.act(device, { type: "locate", ask: globeOn(table).id, country, at: table.now });

// what: the country that is asked for, one next door to it, and one far from it.
const around = (table: Table) => {
  const { country } = globeOn(table);
  const near = COUNTRIES.get(country)?.near ?? [];
  const far = [...COUNTRIES.keys()].find(id => id !== country && !near.includes(id)) ?? "";
  return { country, near: near[0] ?? "", far };
};

const reveal = (table: Table) => {
  table.host({ type: "reveal", ask: globeOn(table).id });
  table.wait(SETTLE_MS);
};

const wordsOn = (table: Table, device: string, isAround = false) => {
  const { stage, people, me } = table.view(device);
  if (stage?.kind !== "round" || stage.ask.kind !== "globe") throw new Error("no globe in view");
  return globeWords(stage.ask, { people, me: isAround ? null : me, next: stage.queue[0] });
};

describe("the words after a question on the globe", () => {
  it("tell each phone how close it came, and everyone who found the country", () => {
    const table = setTable();
    table.join("نورة", "سعد", "خالد", "منيرة");
    openRound(table, "globe");
    const { country, near, far } = around(table);
    press(table, "نورة", country);
    press(table, "سعد", near);
    press(table, "خالد", far);
    reveal(table);
    const told = ["نورة", "سعد", "خالد", "منيرة"].map(name => wordsOn(table, name));
    expect(told.map(({ title }) => title)).toEqual(["كفو عليك!", "قريب! هذي جارتها", "ما صابت", "فاتك السؤال"]);
    expect(new Set(told.map(({ detail }) => detail))).toEqual(new Set(["اللي جابها صح: نورة"]));
  });

  it("do not call it found when the best one only came close", () => {
    const table = setTable();
    table.join("نورة", "سعد");
    openRound(table, "globe");
    press(table, "نورة", around(table).near);
    reveal(table);
    expect(wordsOn(table, "سعد").detail).toBe("ما أحد جابها صح");
    expect(wordsOn(table, HOST).title).toBe("انكشف الجواب");
  });

  it("call whoever played by name when one phone goes around, and then whoever is next", () => {
    const table = setTable();
    for (const name of ["جدي", "ريان"]) table.host({ type: "seat", name });
    openRound(table, "globe");
    const playerNow = () => table.game.people.find(({ id }) => id === globeOn(table).player)?.name ?? "";
    const first = playerNow();
    const second = first === "جدي" ? "ريان" : "جدي";
    press(table, HOST, around(table).near);
    reveal(table);
    expect(wordsOn(table, HOST, true)).toMatchObject({ title: `${first}: قريب!`, detail: `الدور الجاي: ${second}` });

    table.host({ type: "next", ask: globeOn(table).id });
    table.wait(HANDOVER_MS);
    expect(playerNow()).toBe(second);
    reveal(table);
    expect(wordsOn(table, HOST, true)).toMatchObject({
      title: `${second}: بدون جواب`,
      detail: "خلصت الأدوار، باقي النتائج",
    });
  });

  it("say nothing of turns to somebody who plays alone", () => {
    const table = setTable();
    table.host({ type: "seat", name: "جدي" });
    openRound(table, "globe");
    press(table, HOST, globeOn(table).country);
    reveal(table);
    expect(wordsOn(table, HOST, true)).toMatchObject({ title: "جدي: جابها صح!", detail: "" });
  });
});
