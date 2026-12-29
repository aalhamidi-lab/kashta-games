import { describe, expect, it } from "vitest";

import type { GameView } from "#game/index.ts";
import { openRound, setTable, type Table } from "#game/test/table.ts";
import { cueBetween } from "#web/sound/moments.ts";

const HOST = "host-phone";

const crowd = () => {
  const table = setTable();
  table.act(HOST, { type: "join", name: "سعد", isReturning: false });
  table.join("نورة");
  table.join("فهد");
  return table;
};

// what: what each device hears when this happens at the table. The first one speaks for the room.
const heard = (table: Table, devices: string[], happen: () => void) => {
  const before = devices.map(device => table.view(device));
  happen();
  return devices.map((device, place) =>
    cueBetween(before[place] ?? table.view(device), table.view(device), place === 0)
  );
};

const answer = (table: Table, device: string) => {
  const { stage } = table.view(device);
  if (stage?.kind !== "round") throw new Error("no question in view");
  table.act(device, { type: "answer", ask: stage.ask.id, option: 0, at: table.now });
};

const speakerIn = ({ stage }: GameView) => (stage?.kind === "turn" ? stage.speaker : null);

describe("the sound of what others do", () => {
  it("lets one device alone greet whoever comes in, and the newcomer hears it too", () => {
    const table = crowd();
    expect(heard(table, [HOST, "نورة", "ريم"], () => table.join("ريم"))).toEqual(["arrive", null, "arrive"]);
  });

  it("turns the page for everyone when the host picks a segment", () => {
    const table = crowd();
    const pick = () => table.host({ type: "segment", segment: "quiz" });
    expect(heard(table, [HOST, "نورة"], pick)).toEqual(["page", "page"]);
  });

  it("drops a grain for each answer of the others, and none for its own", () => {
    const table = crowd();
    openRound(table, "quiz");
    expect(heard(table, [HOST, "نورة"], () => answer(table, "نورة"))).toEqual(["drop", null]);
    expect(heard(table, [HOST, "نورة"], () => answer(table, HOST))).toEqual([null, null]);
  });

  it("knocks on the phone of whoever has to speak, and on no other", () => {
    const table = crowd();
    table.host({ type: "segment", segment: "talk" });
    const devices = [HOST, "نورة", "فهد"];
    const cues = heard(table, devices, () => table.host({ type: "draw", after: null }));
    const speaker = devices.findIndex(device => table.view(device).me === speakerIn(table.view(device)));
    expect(speaker).toBeGreaterThan(-1);
    expect(cues).toEqual(devices.map((_, place) => (place === speaker ? "knock" : "flip")));
  });

  it("calls everyone who has to rate, once the speaker is done, and not the speaker", () => {
    const table = crowd();
    const devices = [HOST, "نورة", "فهد"];
    table.host({ type: "segment", segment: "talk" });
    table.host({ type: "draw", after: null });
    const { stage } = table.view(HOST);
    if (stage?.kind !== "turn") throw new Error("nobody was called");
    table.host({ type: "begin", turn: stage.id });
    const cues = heard(table, devices, () => table.host({ type: "finish", turn: stage.id }));
    expect(cues).toEqual(devices.map(device => (table.view(device).me === stage.speaker ? null : "knock")));
  });

  it("turns over each clue for everyone", () => {
    const table = crowd();
    openRound(table, "prophet");
    const cluesOn = () => {
      const { stage } = table.view(HOST);
      return stage?.kind === "round" && stage.ask.kind === "clue" ? stage.ask.clues.length : 0;
    };
    const first = cluesOn();
    const cues = heard(table, [HOST, "نورة"], () => table.untilNext());
    expect(cluesOn()).toBe(first + 1);
    expect(cues).toEqual(["flip", "flip"]);
  });
});
