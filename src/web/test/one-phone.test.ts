import { describe, expect, it } from "vitest";

import { balloonsOn, huntOver } from "#game/test/hunt.ts";
import { askOn, openRound, setTable, type Table } from "#game/test/table.ts";
import { guideFor, roomGuideFor } from "#web/copy/guide.ts";
import { ALONE_POLL_GUIDE, HOST_GUIDE, PLAYER_GUIDE, SOLO_GUIDE } from "#web/copy/guides.ts";
import { scoringFor } from "#web/copy/points.ts";
import { stepsFor } from "#web/host/steps.ts";
import { turnCall } from "#web/stage/turn/turn-call.ts";
import { turnsToCome } from "#web/table/one-phone.ts";

const HOST = "host-phone";

interface Seats {
  host?: string;
  phones?: string[];
  guests?: string[];
}

const tableOf = ({ host, phones = [], guests = [] }: Seats) => {
  const table = setTable();
  if (host !== undefined) table.act(HOST, { type: "join", name: host, isReturning: false });
  table.join(...phones);
  for (const name of guests) table.host({ type: "seat", name });
  return table;
};

const PASS_IT = "، مرّروا الجوال";

// what: how a phone calls all the turns of a round, in whatever order they come.
const callsOn = (table: Table, device: string) => {
  const calls = new Set<string>();
  openRound(table, "balloons");
  while (table.game.stage?.kind === "round" && !table.game.stage.isOver) {
    const view = table.view(device);
    if (view.stage?.kind !== "round" || view.stage.ask.kind !== "balloons") throw new Error("no balloons in view");
    const call = turnCall(view.stage.ask, view);
    calls.add(`${call?.title ?? ""}${call?.isPassedOn === true ? PASS_IT : ""}`);
    huntOver(table);
    table.host({ type: "next", ask: askOn(table).id });
  }
  return calls;
};

describe("balloons with one phone", () => {
  it.each<Seats>([
    { host: "سعد", guests: ["جدي", "ريان"] },
    { host: "سعد", phones: ["نورة"], guests: ["جدي"] },
    { phones: ["نورة"], guests: ["جدي"] },
    { guests: ["جدي", "ريان"] },
    { host: "سعد" },
  ])("tell the host how many turns there will be, the way the game counts them: %j", seats => {
    const table = tableOf(seats);
    const told = turnsToCome(table.view(HOST));
    openRound(table, "balloons");
    const { stage } = table.game;
    const total = stage?.kind === "round" ? stage.total : 0;
    expect(told).toBe(balloonsOn(table).player === null ? 0 : total);
  });

  it("call the host by name too, because the phone is still with whoever played before", () => {
    const table = tableOf({ host: "سعد", guests: ["جدي"] });
    expect(callsOn(table, HOST)).toEqual(new Set([`الدور على سعد${PASS_IT}`, `الدور على جدي${PASS_IT}`]));
  });

  it("say «your turn» to a player who has a phone of their own", () => {
    const seats = { phones: ["نورة"], guests: ["جدي"] };
    expect(callsOn(tableOf(seats), "نورة")).toEqual(new Set(["دورك!", "الدور على جدي"]));
    expect(callsOn(tableOf(seats), HOST)).toEqual(new Set(["الدور على نورة", `الدور على جدي${PASS_IT}`]));
  });

  it("are explained as a phone that goes around, on the television too, for as long as there is only one", () => {
    const alone = tableOf({ host: "سعد", guests: ["جدي"] });
    expect(guideFor("balloons", alone.view(HOST), false)).toBe(SOLO_GUIDE.balloons);
    expect(roomGuideFor("balloons", alone.view("television"))).toBe(SOLO_GUIDE.balloons);
    alone.join("نورة");
    expect(guideFor("quiz", alone.view(HOST), false)).toContain(HOST_GUIDE.quiz);
    expect(roomGuideFor("quiz", alone.view("television"))).toContain(PLAYER_GUIDE.quiz);
  });

  it("tell everyone of the turns after theirs, and promise the first to finish nothing more than the others", () => {
    const table = tableOf({ host: "سعد", phones: ["نورة"], guests: ["جدي"] });
    const guides = [
      guideFor("search", table.view(HOST), false),
      guideFor("search", table.view("نورة"), false),
      roomGuideFor("search", table.view("television")),
    ];
    for (const guide of guides) {
      expect(guide).toContain("واللي بدون جوال ياخذ دوره بعدكم");
    }
    const extraIn = (view: ReturnType<Table["view"]>) => scoringFor("search", view).rules.at(-1)?.text;
    expect(extraIn(table.view(HOST))).toBe("زيادة لكل واحد يلقاها كلها");
    expect(extraIn(tableOf({ phones: ["نورة", "سعد"] }).view(HOST))).toBe("زيادة لأول واحد يلقاها كلها");
    expect(guideFor("globe", table.view(HOST), false)).toContain("وإذا صح اضغط اسمه ياخذ ١٠");
    expect(guideFor("recall", table.view(HOST), false)).toContain("وإذا جابها كلها اضغط اسمه ياخذ ١٠");
    expect(roomGuideFor("sure", table.view("television"))).toContain("اللي بدون جوال يقول جوابه قبل الكشف، والصح بـ١٠");
    expect(guideFor("quiz", table.view(HOST), false)).toContain(HOST_GUIDE.quiz);
  });

  it("say nothing of turns to somebody who plays alone, and promise as many topics as there will be", () => {
    const table = tableOf({ guests: ["جدي"] });
    table.host({ type: "segment", segment: "balloons" });
    expect(stepsFor(table.view(HOST), false).main?.label).toBe("ابدأ ٣ مواضيع");
    expect(guideFor("balloons", table.view(HOST), true)).toBe(PLAYER_GUIDE.balloons);
    expect(guideFor("quiz", table.view(HOST), true)).toBe(SOLO_GUIDE.quiz);
    expect(callsOn(table, HOST)).toEqual(new Set([""]));
  });

  it("promise nobody a rating in a poll that is played alone", () => {
    const table = tableOf({ guests: ["جدي"] });
    expect(guideFor("poll", table.view(HOST), true)).toBe(ALONE_POLL_GUIDE);
    expect(roomGuideFor("poll", table.view("television"))).toBe(ALONE_POLL_GUIDE);
    table.host({ type: "seat", name: "جدتي" });
    expect(guideFor("poll", table.view(HOST), true)).toBe(SOLO_GUIDE.poll);
  });

  it("let the host put a turn off while the phone is on its way, and not once the balloons fly", () => {
    const table = tableOf({ host: "سعد", guests: ["جدي"] });
    openRound(table, "balloons");
    const labels = (isOpen: boolean) => stepsFor(table.view(HOST), isOpen).others?.map(({ label }) => label);
    expect(labels(false)).toEqual(["غيّر اللاعب"]);
    expect(labels(true)).toEqual([]);
    huntOver(table);
    table.host({ type: "next", ask: askOn(table).id });
    // why: whoever plays last has nobody to change places with, and may still have gone home.
    const last = stepsFor(table.view(HOST), false).others ?? [];
    expect(last.map(({ label, isOff }) => [label, isOff ?? false])).toEqual([
      ["مو موجود", false],
      ["غيّر اللاعب", true],
    ]);
  });

  it("are not called flying before the first one rises", () => {
    const table = tableOf({ host: "سعد", guests: ["جدي"] });
    openRound(table, "balloons");
    expect(stepsFor(table.view(HOST), false).main?.label).toBe("استعدوا…");
    expect(stepsFor(table.view(HOST), true).main?.label).toBe("البالونات طايرة…");
  });
});
