import { describe, expect, it } from "vitest";

import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { stepsFor } from "#web/host/steps.ts";
import { matesStatus, matesTitle, matesWords, nobodyGuessedOnTv } from "#web/stage/mates/mates-words.ts";

const viewOn = (table: Table, device: string) => {
  const view = table.view(device);
  if (view.stage?.kind !== "round" || view.stage.ask.kind !== "mates") throw new Error("nobody to guess about");
  return { ...view, ask: view.stage.ask };
};

const statusOn = (table: Table, device: string) => {
  const { ask, people, me } = viewOn(table, device);
  return matesStatus(ask, people, { picked: ask.mine, me });
};

const endOn = (table: Table, device: string) => {
  const { ask, people, me } = viewOn(table, device);
  return matesWords(ask, people, me);
};

const pick = (table: Table, device: string, option: number) =>
  table.act(device, { type: "answer", ask: askOn(table).id, option, at: table.now });

const open = () => {
  const table = setTable();
  table.join("خالد", "نورة", "سعد");
  openRound(table, "mates");
  const ask = askOn(table);
  const names = ["خالد", "نورة", "سعد"];
  const about = names.find(name => table.view(name).me === (ask.kind === "mates" ? ask.about : "")) ?? "";
  const [first = "", second = ""] = names.filter(name => name !== about);
  return { table, about, first, second };
};

describe("the words of «تعرّف على ربعك»", () => {
  it("ask one for their own taste, and the others for a guess", () => {
    const { table, about, first } = open();
    const mine = viewOn(table, about);
    const theirs = viewOn(table, first);
    expect(matesTitle(mine.ask, mine.people, mine.me)).toBe("وش اختيارك؟");
    expect(matesTitle(theirs.ask, theirs.people, theirs.me)).toBe(`وش اختيار ${about}؟`);
    expect(statusOn(table, about)).toBe("جاوب بالسر، والربع يتوقعون");
    expect(statusOn(table, first)).toBe("وش تتوقع؟");
  });

  it("tell each of them how it ended", () => {
    const { table, about, first, second } = open();
    pick(table, about, 1);
    pick(table, first, 1);
    pick(table, second, 0);
    table.wait(1000);
    expect(endOn(table, about)).toMatchObject({ title: "عرفوك!", detail: `اللي عرف جوابك: ${first}` });
    expect(endOn(table, first)).toMatchObject({ mood: "cheer", detail: `اللي جابها صح: ${first}` });
    expect(endOn(table, second)).toMatchObject({ mood: "oops", title: "ما صابت" });
  });

  it("do not say that nobody knew it while spoken guesses are still to be counted", () => {
    const { table, about, first, second } = open();
    table.host({ type: "seat", name: "جدتي" });
    pick(table, about, 1);
    pick(table, first, 0);
    pick(table, second, 0);
    table.wait(1000);
    const { ask, people } = viewOn(table, "host-phone");
    expect(nobodyGuessedOnTv(ask, people)).toBe("مين توقعها صح؟");
    expect(endOn(table, first).detail).toBe("ما أحد توقعها صح من جواله");
    const phones = people.filter(({ name }) => name !== "جدتي");
    expect(nobodyGuessedOnTv(ask, phones)).toBe("ما أحد توقعها صح");
  });

  it("send the host to ask whoever has not said it, with a way to go on without them", () => {
    const { table, about, first } = open();
    pick(table, first, 1);
    table.wait(60_000);
    expect(statusOn(table, about)).toBe("التوقعات وصلت، اضغط جوابك");
    expect(statusOn(table, first)).toBe(`الجواب عند ${about}، اسمعوه`);
    expect(statusOn(table, "host-phone")).toBe(`اسألوا ${about}، واضغط الجواب`);
    const { main, others = [] } = stepsFor(table.view("host-phone"), true);
    expect(main).toMatchObject({ label: "اضغط الجواب", isOff: true });
    expect(others.map(({ command }) => command.type)).toEqual(["passTurn"]);
  });
});
