import { describe, expect, it } from "vitest";

import { JUDGE_SECONDS, SETTLE_MS, TELL_SECONDS } from "#game/index.ts";
import { phoneOf, taleOn } from "#game/test/party.ts";
import { setTable, type Table } from "#game/test/table.ts";

const begin = (...names: string[]) => {
  const table = setTable();
  table.join(...names);
  table.host({ type: "segment", segment: "tale" });
  const refusal = table.host({ type: "startRound" });
  return { table, refusal };
};

const tell = (table: Table, isTrue: boolean) => {
  const { id: game, no, teller } = taleOn(table);
  const device = phoneOf(table, teller);
  table.act(device, { type: "chooseTale", game, no, isTrue });
  table.act(device, { type: "endTale", game, no });
};

const votersOn = (table: Table) => {
  const { teller } = taleOn(table);
  return table.game.people.filter(({ id }) => id !== teller).map(({ id }) => id);
};

const judge = (table: Table, person: string, isTrue: boolean) => {
  const { id: game, no } = taleOn(table);
  return table.act(phoneOf(table, person), { type: "judgeTale", game, no, person, isTrue });
};

const push = (table: Table) => {
  const { id: game, step, no } = taleOn(table);
  return table.host({ type: "push", game, step: `${step}${no}` });
};

describe("«صدق ولا هياط؟»", () => {
  it("needs three people", () => {
    expect(begin("أ", "ب").refusal).toBe("needsThreePlayers");
  });

  it("tells nobody but the teller what was chosen before everyone has voted, not even the host", () => {
    const { table } = begin("أ", "ب", "ج");
    const { teller } = taleOn(table);
    tell(table, false);
    expect(table.view(phoneOf(table, teller)).stage).toMatchObject({ mine: false, isTelling: true });
    const [first = "", second = ""] = votersOn(table);
    judge(table, first, true);
    for (const device of [phoneOf(table, first), phoneOf(table, second), "host-phone", "stranger"]) {
      expect(table.view(device).stage).toMatchObject({ mine: null, isTrue: null, votes: {}, voted: [first] });
    }
  });

  it("pays whoever was right, and the teller for whoever was not", () => {
    const { table } = begin("أ", "ب", "ج", "د");
    const { teller } = taleOn(table);
    tell(table, true);
    const [first = "", second = "", third = ""] = votersOn(table);
    expect(judge(table, teller, true)).toBe("movedOn");
    judge(table, first, true);
    expect(judge(table, first, false)).toBe("alreadyAnswered");
    judge(table, second, false);
    judge(table, third, false);
    expect(taleOn(table).step).toBe("shown");
    expect([teller, first, second, third].map(table.earned)).toEqual([6, 5, 0, 0]);
  });

  it("gives everyone one turn, and then it is over", () => {
    const { table } = begin("أ", "ب", "ج");
    const tellers = [1, 2, 3].map(no => {
      expect(taleOn(table)).toMatchObject({ step: "ready", no, total: 3 });
      const { teller } = taleOn(table);
      tell(table, true);
      const [first = "", second = ""] = votersOn(table);
      expect(push(table), "nobody has voted yet").toBe("stillChoosing");
      judge(table, first, true);
      expect(push(table), "half of them is not most of them").toBe("stillChoosing");
      judge(table, second, true);
      push(table);
      return teller;
    });
    expect(new Set(tellers).size).toBe(3);
    expect(taleOn(table).step).toBe("over");
  });

  it("goes on by itself when the clock runs out", () => {
    const { table } = begin("أ", "ب", "ج");
    const { id: game, no, teller } = taleOn(table);
    table.act(phoneOf(table, teller), { type: "chooseTale", game, no, isTrue: true });
    table.wait(TELL_SECONDS * 1000 + SETTLE_MS);
    expect(taleOn(table).step).toBe("voting");
    table.wait(JUDGE_SECONDS * 1000 + SETTLE_MS);
    expect(taleOn(table).step).toBe("shown");
  });

  it("offers another topic, and only to whoever tells", () => {
    const { table } = begin("أ", "ب", "ج");
    const { id: game, no, teller, topic } = taleOn(table);
    const [other = ""] = votersOn(table);
    expect(table.act(phoneOf(table, other), { type: "changeTale", game, no })).toBe("notYourTurn");
    expect(table.act(phoneOf(table, other), { type: "chooseTale", game, no, isTrue: true })).toBe("notYourTurn");
    table.act(phoneOf(table, teller), { type: "changeTale", game, no });
    expect(taleOn(table).topic).not.toBe(topic);
  });

  it("puts off whoever stepped out, and passes over whoever left", () => {
    const { table } = begin("أ", "ب", "ج", "د");
    const { id: game, no, teller } = taleOn(table);
    table.host({ type: "passSpeaker", game, no });
    expect(taleOn(table).teller).not.toBe(teller);
    expect(taleOn(table).queue.at(-1)).toBe(teller);
    const leaving = taleOn(table).teller;
    table.host({ type: "unseat", person: leaving });
    expect(taleOn(table)).toMatchObject({ step: "ready", no: 1, total: 3 });
    expect(taleOn(table).teller).not.toBe(leaving);
  });
});
