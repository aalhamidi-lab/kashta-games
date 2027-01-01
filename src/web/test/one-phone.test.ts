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
  table.seat(...guests);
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
    { host: "سعد", phones: ["نورة"] },
    { phones: ["نورة"], guests: ["جدي"] },
    { guests: ["جدي", "ريان"] },
    { guests: ["سعد"] },
  ])("tell the host how many turns there will be, the way the game counts them: %j", seats => {
    const table = tableOf(seats);
    const told = turnsToCome(table.view(HOST));
    openRound(table, "balloons");
    const { stage, people } = table.game;
    const isAround = balloonsOn(table).player !== null && people.length > 1;
    expect(told).toBe(stage?.kind === "round" && isAround ? stage.total : 0);
  });

  it("call the host by name too, because the phone is still with whoever played before", () => {
    const table = tableOf({ host: "سعد", guests: ["جدي"] });
    expect(callsOn(table, HOST)).toEqual(new Set([`الدور على سعد${PASS_IT}`, `الدور على جدي${PASS_IT}`]));
  });

  it("are explained as a phone that goes around, on the television too, for as long as the host keeps it so", () => {
    const table = tableOf({ host: "سعد", phones: ["نورة"], guests: ["جدي"] });
    expect(guideFor("balloons", table.view(HOST))).toBe(SOLO_GUIDE.balloons);
    expect(roomGuideFor("balloons", table.view("television"))).toBe(SOLO_GUIDE.balloons);
    const extraIn = () => scoringFor("search", table.view(HOST)).rules.at(-1)?.text;
    expect(extraIn()).toBe("زيادة لكل واحد يلقاها كلها");
    table.host({ type: "way", isOnePhone: false });
    expect(guideFor("quiz", table.view(HOST))).toBe(HOST_GUIDE.quiz);
    expect(roomGuideFor("quiz", table.view("television"))).toBe(PLAYER_GUIDE.quiz);
    expect(extraIn()).toBe("زيادة لأول واحد يلقاها كلها");
  });

  it("say nothing of turns to somebody who plays alone, and promise as many topics as there will be", () => {
    const table = tableOf({ guests: ["جدي"] });
    table.host({ type: "segment", segment: "balloons" });
    expect(stepsFor(table.view(HOST), false).main?.label).toBe("ابدأ ٣ مواضيع");
    expect(guideFor("balloons", table.view(HOST))).toBe(PLAYER_GUIDE.balloons);
    expect(guideFor("quiz", table.view(HOST))).toBe(SOLO_GUIDE.quiz);
    expect(callsOn(table, HOST)).toEqual(new Set([""]));
  });

  it("promise nobody a rating in a poll that is played alone", () => {
    const table = tableOf({ guests: ["جدي"] });
    expect(guideFor("poll", table.view(HOST))).toBe(ALONE_POLL_GUIDE);
    expect(roomGuideFor("poll", table.view("television"))).toBe(ALONE_POLL_GUIDE);
    table.seat("جدتي");
    expect(guideFor("poll", table.view(HOST))).toBe(SOLO_GUIDE.poll);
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
