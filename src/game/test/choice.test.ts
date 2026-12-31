import { describe, expect, it } from "vitest";

import { LEAD_MS, REVEAL_MS, TRAVEL_MS } from "#game/index.ts";
import { askOn, choiceOn, openRound, setTable, type Table } from "#game/test/table.ts";

const answer = (table: Table, name: string, option: number, at = table.now) =>
  table.act(name, { type: "answer", ask: askOn(table).id, option, at });

describe("the quiz", () => {
  it("closes on the slowest phone and gives ten to everyone who was right", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "quiz");
    const { right, wrong, options } = choiceOn(table);
    expect(options).toHaveLength(4);
    table.wait(2000);
    expect(answer(table, "أ", right)).toBeNull();
    expect(answer(table, "أ", wrong)).toBe("alreadyAnswered");
    expect(askOn(table).closedAt).toBeNull();
    answer(table, "ب", right);
    table.wait(TRAVEL_MS / 2);
    expect(answer(table, "ج", right)).toBe("late");
    table.wait(TRAVEL_MS / 2);
    expect(askOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([10, 10, 0]);
  });

  it.each(["quiz", "verse"] as const)("waits for both phones of the %s when there are only two", segment => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, segment);
    const { right } = choiceOn(table);
    answer(table, "أ", right);
    table.wait(8000);
    expect(askOn(table).closedAt).toBeNull();
    expect(answer(table, "ب", right)).toBeNull();
    expect(askOn(table).closedAt).toBe(table.now);
    table.wait(TRAVEL_MS);
    expect(table.points()).toEqual([10, 10]);
  });

  it("does not wait for the second of two phones once it is gone, and stops at the end of the time", () => {
    const table = setTable({ settings: { answerSeconds: 20 } });
    table.join("أ", "ب");
    openRound(table, "quiz");
    answer(table, "أ", choiceOn(table).right);
    table.wait(20_000 + TRAVEL_MS);
    expect(askOn(table).isRevealed).toBe(true);
    table.wait(REVEAL_MS + LEAD_MS);
    answer(table, "أ", choiceOn(table).right);
    expect(askOn(table).closedAt).toBeNull();
    table.drop("ب");
    table.wait(1000);
    expect(askOn(table).closedAt).not.toBeNull();
  });

  it("still counts an answer tapped in time that arrives over a slow connection", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "quiz");
    const { right } = choiceOn(table);
    table.wait(5000);
    const tappedAt = table.now;
    table.wait(100);
    answer(table, "أ", right);
    answer(table, "ب", right);
    table.wait(400);
    expect(answer(table, "ج", right, tappedAt)).toBeNull();
    expect(table.points()).toEqual([10, 10, 10]);
  });

  it("closes when the time is up and moves to the next question by itself", () => {
    const table = setTable({ settings: { answerSeconds: 20, quizCount: 2 } });
    table.join("أ", "ب", "ج");
    openRound(table, "quiz");
    const first = choiceOn(table);
    table.wait(20_000 + TRAVEL_MS);
    expect(askOn(table).isRevealed).toBe(true);
    table.wait(REVEAL_MS);
    expect(choiceOn(table).id).not.toBe(first.id);
    expect(askOn(table).opensAt).toBe(table.now + LEAD_MS);
    table.wait(LEAD_MS + 20_000 + TRAVEL_MS + REVEAL_MS);
    expect(table.game.stage).toMatchObject({ isOver: true, no: 2, total: 2 });
  });

  it("picks up one step at a time after the server slept through a question", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "quiz");
    table.sleep(3_600_000);
    expect(table.game.stage).toMatchObject({ no: 1, ask: { isRevealed: true, nextAt: table.now + REVEAL_MS } });
  });

  it("does not wait for a phone that went away", () => {
    const table = setTable();
    table.join("أ", "ب", "ج", "د");
    openRound(table, "quiz");
    table.drop("د");
    answer(table, "أ", choiceOn(table).right);
    expect(askOn(table).closedAt).toBeNull();
    answer(table, "ب", choiceOn(table).right);
    expect(askOn(table).closedAt).toBe(table.now);
  });

  it("asks only for verses in the verse segment, whatever the level", () => {
    const table = setTable({ settings: { level: 3, quizCount: 30 } });
    table.join("أ");
    openRound(table, "verse");
    const seen = new Set<string>();
    while (table.game.stage?.kind === "round" && !table.game.stage.isOver) {
      const { category, text } = choiceOn(table);
      expect(category).toBe("أكمل الآية");
      seen.add(text);
      table.untilNext();
    }
    expect(seen.size).toBe(30);
  });

  it("says where every ending of a verse stands, but not before the answer is out", () => {
    const table = setTable({ settings: { level: 3 } });
    table.join("أ", "ب");
    openRound(table, "verse");
    const { id: ask, right, options } = choiceOn(table);
    expect(table.view("أ").stage).toMatchObject({ ask: { origins: [] } });
    table.host({ type: "reveal", ask });
    table.wait(TRAVEL_MS);
    const { origins } = choiceOn(table);
    expect(table.view("أ").stage).toMatchObject({ ask: { origins } });
    expect(origins).toHaveLength(options.length);
    expect(origins).not.toContain("");
    expect(origins[right]).toMatch(/^سورة .+، آية [٠-٩]+$/);
  });

  it("says nothing of the kind in the quiz", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "quiz");
    table.host({ type: "reveal", ask: choiceOn(table).id });
    table.wait(TRAVEL_MS);
    expect(table.view("أ").stage).toMatchObject({ ask: { isRevealed: true, origins: [] } });
  });

  it("offers the closest endings of a verse, whatever the order they stand in", () => {
    const table = setTable({ settings: { level: 3, quizCount: 10 } });
    table.join("أ");
    openRound(table, "verse");
    const { text, options } = choiceOn(table);
    const verse = table.bank.questions.find(question => question.text === text);
    expect(new Set(options)).toEqual(new Set([verse?.answer, ...(verse?.wrong.slice(0, 3) ?? [])]));
  });

  it("prefers the chosen level and stays inside the chosen categories", () => {
    const table = setTable({ settings: { level: 3, categories: ["القرآن الكريم"], quizCount: 5 } });
    table.join("أ");
    openRound(table, "quiz");
    expect(choiceOn(table).category).toBe("القرآن الكريم");
  });

  it("lets the host reveal, skip the pause and stop", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "quiz");
    const ask = askOn(table).id;
    expect(table.host({ type: "next", ask })).toBe("movedOn");
    expect(table.host({ type: "reveal", ask })).toBeNull();
    table.wait(TRAVEL_MS);
    expect(table.host({ type: "next", ask })).toBeNull();
    expect(table.host({ type: "next", ask })).toBe("movedOn");
    const round = table.game.stage?.id ?? "";
    expect(table.host({ type: "stopRound", round })).toBeNull();
    expect(table.game.stage).toMatchObject({ isOver: true });
    expect(table.host({ type: "startRound" })).toBeNull();
  });

  it("stays on the answer until the host moves on when nobody has a phone", () => {
    const table = setTable();
    table.host({ type: "seat", name: "أ" });
    openRound(table, "quiz");
    table.untilNext();
    expect(table.untilNext()).toBe(true);
    expect(askOn(table)).toMatchObject({ isRevealed: true, nextAt: null });
    expect(table.untilNext()).toBe(false);
    expect(table.host({ type: "next", ask: askOn(table).id })).toBeNull();
    expect(table.game.stage).toMatchObject({ no: 2 });
  });

  it("keeps running to the end after the host's phone closes", () => {
    const table = setTable({ settings: { quizCount: 5 } });
    table.join("أ", "ب");
    openRound(table, "quiz");
    table.drop("host-phone");
    while (table.untilNext());
    expect(table.game.stage).toMatchObject({ isOver: true, no: 5 });
  });
});

describe("the fastest answer", () => {
  it("goes to whoever tapped first, even when their answer arrives second", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "fast");
    const { right, options } = choiceOn(table);
    expect(options).toHaveLength(6);
    table.wait(2000);
    const slowTap = table.now;
    table.wait(200);
    answer(table, "أ", right);
    table.wait(300);
    expect(answer(table, "ب", right, slowTap)).toBeNull();
    expect(answer(table, "ج", right)).toBe("late");
    table.wait(TRAVEL_MS);
    expect(table.points()).toEqual([0, 10, 0]);
  });

  it("locks a phone after a wrong answer and tells it at once", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "fast");
    const { right, wrong } = choiceOn(table);
    answer(table, "أ", wrong);
    expect(answer(table, "أ", right)).toBe("alreadyAnswered");
    expect(table.view("أ").stage).toMatchObject({ ask: { isMineRight: false, right: null } });
    expect(table.view("ب").stage).toMatchObject({ ask: { isMineRight: null, right: null } });
    answer(table, "ب", wrong);
    answer(table, "ج", wrong);
    expect(askOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([0, 0, 0]);
  });

  it("names the winner as soon as every phone says it has sent all it had, and not before", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "fast");
    answer(table, "أ", choiceOn(table).right);
    table.nothingMore("ب");
    expect(askOn(table).isRevealed).toBe(false);
    table.nothingMore("ج");
    expect(askOn(table).isRevealed).toBe(true);
    expect(table.points()).toEqual([10, 0, 0]);
  });

  it("gives the race to a tap that was first and took almost two seconds to arrive", () => {
    const table = setTable();
    table.join("أ", "ب", "ج");
    openRound(table, "fast");
    const { right } = choiceOn(table);
    table.wait(1000);
    const first = table.now - 5;
    answer(table, "أ", right);
    table.nothingMore("ج");
    table.wait(TRAVEL_MS - 100);
    expect(answer(table, "ب", right, first)).toBeNull();
    table.wait(100);
    expect(table.points()).toEqual([0, 10, 0]);
  });

  it("waits two seconds and no longer for a phone that says nothing", () => {
    const table = setTable();
    table.join("أ", "ب");
    openRound(table, "fast");
    answer(table, "أ", choiceOn(table).right);
    table.wait(TRAVEL_MS - 1);
    expect(askOn(table).isRevealed).toBe(false);
    table.wait(1);
    expect(askOn(table).isRevealed).toBe(true);
  });

  it("refuses taps before the question opens and does not believe a tap from long ago", () => {
    const table = setTable();
    table.join("أ", "ب");
    table.host({ type: "segment", segment: "fast" });
    table.host({ type: "startRound" });
    expect(answer(table, "أ", 0)).toBe("tooEarly");
    table.wait(8000);
    answer(table, "أ", choiceOn(table).right, 0);
    expect(choiceOn(table).picks[table.game.people[0]?.id ?? ""]?.at).toBe(table.now - TRAVEL_MS);
  });
});
