import { describe, expect, it } from "vitest";

import { FACES, TRAVEL_MS } from "#game/index.ts";
import { choiceOn, openRound, setTable, type Table } from "#game/test/table.ts";

const names = (count: number) => Array.from({ length: count }, (_, place) => `لاعب ${place + 1}`);

describe("the table", () => {
  it("refuses a name that is already playing, however it is spelled", () => {
    const table = setTable();
    table.join("أحمد");
    table.present.add("second");
    expect(table.act("second", { type: "join", name: " احمد ", isReturning: false })).toBe("nameTaken");
    expect(table.act("second", { type: "join", name: "   ", isReturning: false })).toBe("nameEmpty");
    expect(table.act("second", { type: "join", name: "أحمد سالم", isReturning: false })).toBeNull();
  });

  it("puts another name to someone and keeps their points, and never the name of another", () => {
    const table = setTable();
    table.join("سعد", "نورة", "جدتي");
    const [saad = "", , grandma = ""] = table.game.people.map(({ id }) => id);
    table.host({ type: "award", person: saad });
    expect(table.act("سعد", { type: "name", name: " أبو  سعود " })).toBeNull();
    expect(table.act("سعد", { type: "name", name: "نوره" })).toBe("nameTaken");
    expect(table.act("سعد", { type: "name", name: "  " })).toBe("nameEmpty");
    expect(table.act("نورة", { type: "rename", person: saad, name: "غيره" })).toBe("notHost");
    table.host({ type: "rename", person: grandma, name: "جدتي موضي" });
    expect(table.game.people.map(({ name }) => name)).toEqual(["أبو سعود", "نورة", "جدتي موضي"]);
    expect(table.points()).toEqual([10, 0, 0]);
  });

  it("gives a seat back to someone who returns on another phone", () => {
    const table = setTable();
    table.join("سارة");
    table.host({ type: "award", person: table.game.people[0]?.id ?? "" });
    table.drop("سارة");
    expect(table.act("new-phone", { type: "join", name: "سارة", isReturning: false })).toBe("nameAway");
    expect(table.act("new-phone", { type: "join", name: "سارة", isReturning: true })).toBeNull();
    expect(table.game.people).toHaveLength(1);
    expect(table.points()).toEqual([10]);
  });

  it("lets someone the host added by name take their seat with a phone", () => {
    const table = setTable();
    table.seat("أبوي");
    expect(table.act("dad", { type: "join", name: "ابوي", isReturning: true })).toBe("onePhone");
    table.host({ type: "way", isOnePhone: false });
    expect(table.act("dad", { type: "join", name: "ابوي", isReturning: true })).toBeNull();
    expect(table.view("dad").me).toBe(table.game.people[0]?.id);
  });

  it("stops at the number of seats and counts only people still sitting", () => {
    const table = setTable({ settings: { seats: 3 } });
    table.join("أ", "ب", "ج");
    expect(table.act("late", { type: "join", name: "د", isReturning: false })).toBe("tableFull");
    table.act("ب", { type: "leave" });
    expect(table.act("late", { type: "join", name: "د", isReturning: false })).toBeNull();
  });

  it("keeps out whoever the host sent away, until the host lets them back", () => {
    const table = setTable();
    table.join("فهد", "نورة");
    const [fahad] = table.game.people.map(({ id }) => id);
    table.host({ type: "unseat", person: fahad ?? "" });
    for (const name of ["فهد", "غيره"]) {
      expect(table.act("فهد", { type: "join", name, isReturning: false })).toBe("dismissed");
    }
    expect(table.view("فهد")).toMatchObject({ isDismissed: true, dismissed: [] });
    expect(table.view("host-phone").dismissed).toEqual([{ id: fahad, name: "فهد" }]);
    table.host({ type: "newGame" });
    expect(table.view("فهد").isDismissed).toBe(true);
    table.host({ type: "letBack", person: fahad ?? "" });
    expect(table.act("فهد", { type: "join", name: "فهد", isReturning: false })).toBeNull();
  });

  it("keeps the points of someone who leaves and gives them back when they return", () => {
    const table = setTable();
    table.join("فهد", "نورة");
    table.host({ type: "award", person: table.game.people[0]?.id ?? "" });
    table.act("فهد", { type: "leave" });
    table.act("نورة", { type: "leave" });
    table.host({ type: "segment", segment: "talk" });
    expect(table.points()).toEqual([10]);
    table.act("فهد", { type: "join", name: "فهد", isReturning: false });
    expect(table.view("فهد").people).toMatchObject([{ name: "فهد", points: 10, isGone: false }]);
  });

  it("gives everyone their own face while there are enough", () => {
    const table = setTable({ settings: { seats: 30 } });
    table.join(...names(FACES));
    expect(new Set(table.game.people.map(({ face }) => face)).size).toBe(FACES);
    const [first, second] = table.game.people;
    expect(table.act(first?.name ?? "", { type: "face", face: second?.face ?? 0 })).toBe("faceTaken");
    table.join("واحد زيادة");
    expect(table.game.people).toHaveLength(FACES + 1);
  });
});

describe("points by hand", () => {
  it("adds ten, takes the last one back and clears", () => {
    const table = setTable();
    table.join("أ", "ب");
    const [first, second] = table.game.people.map(({ id }) => id);
    table.host({ type: "award", person: first ?? "" });
    table.host({ type: "award", person: second ?? "" });
    expect(table.view("host-phone").lastAward).toEqual({ person: second, points: 10 });
    table.host({ type: "undo" });
    expect(table.points()).toEqual([10, 0]);
    table.host({ type: "clearPoints" });
    expect(table.points()).toEqual([0, 0]);
    expect(table.host({ type: "undo" })).toBeNull();
  });

  it("counts in the round that is on, and leaves it when taken back", () => {
    const table = setTable();
    table.join("أ");
    const person = table.game.people[0]?.id ?? "";
    table.host({ type: "segment", segment: "quiz" });
    table.host({ type: "startRound" });
    table.host({ type: "award", person });
    expect(table.game.stage).toMatchObject({ gains: { [person]: 10 } });
    table.host({ type: "undo" });
    expect(table.game.stage).toMatchObject({ gains: { [person]: 0 } });
  });
});

describe("points for an answer given out loud", () => {
  const winnersSeenBy = (table: Table, device: string) => {
    const { stage } = table.view(device);
    return stage?.kind === "round" ? stage.ask.awards.map(({ person, points }) => [person, points]) : [];
  };

  it("put whoever said it among those who got it right, until they are taken back", () => {
    const table = setTable();
    table.seat("نورة", "جدي");
    openRound(table, "quiz");
    const { id } = choiceOn(table);
    const [first = "", grandpa = ""] = table.game.people.map(person => person.id);
    table.host({ type: "reveal", ask: id });
    table.wait(TRAVEL_MS);
    table.host({ type: "award", person: first, ask: id });
    table.host({ type: "award", person: grandpa, ask: id });
    const both = [
      [first, 10],
      [grandpa, 10],
    ];
    expect(winnersSeenBy(table, "ب")).toEqual(both);
    expect(winnersSeenBy(table, "screen")).toEqual(both);
    table.host({ type: "undo" });
    expect(winnersSeenBy(table, "ب")).toEqual([[first, 10]]);
  });

  it("are for that question alone, and points from the sheet are for none", () => {
    const table = setTable();
    table.seat("جدي");
    const person = table.game.people[0]?.id ?? "";
    openRound(table, "quiz");
    const { id } = choiceOn(table);
    table.host({ type: "reveal", ask: id });
    table.wait(TRAVEL_MS);
    table.host({ type: "award", person });
    expect(winnersSeenBy(table, "screen")).toEqual([]);
    table.host({ type: "award", person, ask: id });
    table.host({ type: "next", ask: id });
    expect(winnersSeenBy(table, "screen")).toEqual([]);
    expect(table.points()).toEqual([20]);
  });
});

describe("the host", () => {
  it("is the only one who can run the game", () => {
    const table = setTable();
    table.join("أ");
    expect(table.act("أ", { type: "segment", segment: "quiz" })).toBe("notHost");
    expect(table.act("أ", { type: "newGame" })).toBe("notHost");
    expect(table.act("أ", { type: "takeOver" })).toBe("hostIsHere");
  });

  it("can be joined by a player, and replaced once their phone is away", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "promote", person: table.game.people[0]?.id ?? "" });
    expect(table.act("أ", { type: "segment", segment: "quiz" })).toBeNull();
    table.isHostAway = true;
    expect(table.act("stranger", { type: "takeOver" })).toBe("notSeated");
    expect(table.act("ب", { type: "takeOver" })).toBeNull();
    expect(table.view("ب").isHost).toBe(true);
    expect(table.view("host-phone").isHost).toBe(true);
  });

  it("starts a new game with the same settings and without questions the group already saw", () => {
    const table = setTable({ settings: { quizCount: 3 } });
    table.join("أ");
    table.host({ type: "segment", segment: "quiz" });
    table.host({ type: "startRound" });
    const seen = table.game.used.questions;
    table.host({ type: "newGame" });
    expect(table.game).toMatchObject({ people: [], stage: null, segment: "idle", ledger: [] });
    expect(table.game.settings.quizCount).toBe(3);
    expect(table.game.used.questions).toEqual(seen);
  });
});
