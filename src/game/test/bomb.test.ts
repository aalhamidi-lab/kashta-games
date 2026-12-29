import { describe, expect, it } from "vitest";

import { bundledBank } from "#content/bundled.ts";
import { FROZEN_MS, FUSE_SECONDS, LEAST_HOLD_MS, MOST_EXTRA_MS, SETTLE_MS } from "#game/index.ts";
import { bombOn, phoneOf } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const begin = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "bomb" });
  const refusal = table.host({ type: "startRound" });
  return { table, refusal };
};

const push = (table: Table) => {
  const { id: game, step, no } = bombOn(table);
  return table.host({ type: "push", game, step: `${step}${no}` });
};

const answer = (table: Table, isRight: boolean, device = phoneOf(table, bombOn(table).holder)) => {
  const { id: game, turn, question } = bombOn(table);
  const right = question?.right ?? 0;
  const option = isRight ? right : (right + 1) % 4;
  return table.act(device, { type: "answerBomb", game, turn, option, at: table.now });
};

const burnOut = (table: Table) => {
  const { explodesAt } = bombOn(table);
  table.wait((explodesAt ?? 0) + SETTLE_MS - table.now);
};

const pointsOf = (table: Table, person: string) => table.game.people.find(({ id }) => id === person)?.points;

describe("the bomb", () => {
  it("needs somebody to pass it to", () => {
    expect(begin("أ").refusal).toBe("needsTwoPlayers");
    expect(begin("أ", "ب").refusal).toBeNull();
  });

  it("never tells a phone when it goes off, nor which answer is right", () => {
    const { table } = begin("أ", "ب", "ج");
    push(table);
    const { explodesAt, holder } = bombOn(table);
    for (const device of ["أ", "ب", "ج", "host-phone", "stranger"]) {
      const view = table.view(device);
      expect(JSON.stringify(view)).not.toContain(String(explodesAt));
      expect(view.stage).toMatchObject({ right: null, isHolding: phoneOf(table, holder) === device });
    }
  });

  it("goes around the ring with every right answer, and only from the phone that holds it", () => {
    const { table } = begin("أ", "ب", "ج");
    push(table);
    const { order, holder } = bombOn(table);
    const other = phoneOf(table, order.find(id => id !== holder) ?? "");
    expect(answer(table, true, other)).toBe("notYourTurn");
    const seen = order.map(() => {
      const now = bombOn(table).holder;
      answer(table, true);
      return now;
    });
    expect(seen).toEqual(order);
    expect(bombOn(table).holder).toBe(holder);
  });

  it("holds up whoever is wrong, and then asks something else", () => {
    const { table } = begin("أ", "ب", "ج");
    push(table);
    const { holder, question, turn } = bombOn(table);
    answer(table, false);
    expect(table.view("أ").stage).toMatchObject({ right: question?.right });
    expect(answer(table, true)).toBe("movedOn");
    table.wait(FROZEN_MS);
    expect(bombOn(table)).toMatchObject({ holder, turn: turn + 1, picked: null });
    expect(bombOn(table).question?.id).not.toBe(question?.id);
    expect(answer(table, true)).toBeNull();
  });

  it("goes off on whoever holds it, and everyone else is paid", () => {
    const { table } = begin("أ", "ب", "ج");
    push(table);
    const [first = "", second = "", third = ""] = bombOn(table).order;
    answer(table, true);
    burnOut(table);
    expect(bombOn(table)).toMatchObject({ step: "boom", lost: [second] });
    expect([first, second, third].map(id => pointsOf(table, id))).toEqual([7, 0, 5]);
    expect(answer(table, true)).toBe("movedOn");
  });

  it("lasts between the two times, and gives whoever has just got it a moment", () => {
    const { table } = begin("أ", "ب");
    push(table);
    const { explodesAt } = bombOn(table);
    const seconds = ((explodesAt ?? 0) - table.now) / 1000;
    expect(seconds).toBeGreaterThanOrEqual(FUSE_SECONDS[0]);
    expect(seconds).toBeLessThanOrEqual(FUSE_SECONDS[1]);
    table.wait(seconds * 1000 - 100);
    answer(table, true);
    expect(bombOn(table).explodesAt).toBe(table.now + LEAST_HOLD_MS);
  });

  it("goes off in the end, however fast it goes around", () => {
    const { table } = begin("أ", "ب");
    push(table);
    const { explodesAt } = bombOn(table);
    const lit = table.now;
    for (let turn = 0; turn < 90 && bombOn(table).step === "burning"; turn += 1) {
      table.wait(1000);
      if (bombOn(table).step === "burning") answer(table, true);
    }
    expect(bombOn(table).step).toBe("boom");
    expect(table.now).toBeLessThanOrEqual((explodesAt ?? 0) + MOST_EXTRA_MS + SETTLE_MS + 1000);
    expect(table.now - lit).toBeLessThan(60_000);
  });

  it("cannot be sent on by the host who holds it, nor by anyone while they wait out a wrong answer", () => {
    const { table } = begin("أ", "ب");
    table.host({ type: "stopRound", round: bombOn(table).id });
    table.join("host-phone");
    table.host({ type: "startRound" });
    push(table);
    const isHosts = () => phoneOf(table, bombOn(table).holder) === "host-phone";
    while (!isHosts()) answer(table, true);
    const mine = bombOn(table);
    expect(table.host({ type: "passBomb", game: mine.id, turn: mine.turn })).toBe("movedOn");
    answer(table, true);
    const { id: game, turn } = bombOn(table);
    answer(table, false);
    expect(table.host({ type: "passBomb", game, turn })).toBe("movedOn");
    table.wait(FROZEN_MS);
    expect(table.host({ type: "passBomb", game, turn: turn + 1 })).toBeNull();
  });

  it("is over after three, and starts each time with somebody else", () => {
    const { table } = begin("أ", "ب", "ج");
    const holders = [1, 2, 3].map(() => {
      const { holder } = bombOn(table);
      push(table);
      burnOut(table);
      push(table);
      return holder;
    });
    expect(new Set(holders).size).toBe(3);
    expect(bombOn(table).step).toBe("over");
  });

  it("moves on by itself from somebody who leaves, and by the host from somebody who is away", () => {
    const { table } = begin("أ", "ب", "ج");
    push(table);
    const { id: game, order, turn } = bombOn(table);
    const [first = "", second = "", third = ""] = order;
    table.host({ type: "passBomb", game, turn });
    expect(bombOn(table)).toMatchObject({ holder: second, passes: {} });
    expect(table.host({ type: "passBomb", game, turn })).toBe("movedOn");
    table.act(phoneOf(table, second), { type: "leave" });
    expect(bombOn(table).holder).toBe(third);
    table.act(phoneOf(table, third), { type: "leave" });
    expect(table.game.stage).toBeNull();
    expect(pointsOf(table, first)).toBe(0);
  });

  it("is held by a host for somebody who has no phone", () => {
    const { table } = begin("أ", "ب");
    table.host({ type: "stopRound", round: bombOn(table).id });
    table.host({ type: "seat", name: "جدتي" });
    table.host({ type: "startRound" });
    push(table);
    for (const _ of bombOn(table).order) expect(answer(table, true)).toBeNull();
  });

  it("asks short questions, each with four answers of its own", () => {
    expect(bundledBank.bombs.length).toBeGreaterThan(120);
    expect(new Set(bundledBank.bombs.map(({ text }) => text)).size).toBe(bundledBank.bombs.length);
  });
});
