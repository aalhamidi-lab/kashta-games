import { describe, expect, it } from "vitest";

import { nextWake, SEGMENTS, type Command } from "#game/index.ts";
import { setTable, type Table } from "#game/test/table.ts";

const PHONES = ["أ", "ب", "ج", "د"];
const MOVES = 400;

const randomFrom = (seed: number) => {
  const state = { value: seed * 7919 + 13 };
  return (count: number) => {
    state.value = (state.value * 48_271 + 11) % 2_147_483_647;
    return state.value % count;
  };
};

const hostMoves = (table: Table, random: (count: number) => number): Command[] => {
  const { stage, people } = table.game;
  const person = people[random(people.length || 1)]?.id ?? "nobody";
  const ask = stage?.kind === "round" ? stage.ask.id : "none";
  const turn = stage?.id ?? "none";
  return [
    { type: "segment", segment: SEGMENTS[random(SEGMENTS.length)] ?? "idle" },
    { type: "startRound" },
    { type: "startRound" },
    { type: "draw", after: stage?.id ?? null },
    { type: "begin", turn },
    { type: "finish", turn },
    { type: "judge", turn, value: random(2) === 0 ? null : 6 },
    { type: "reveal", ask },
    { type: "next", ask },
    { type: "stopRound", round: turn },
    { type: "award", person },
    { type: "undo" },
    { type: "unseat", person },
    { type: "seat", name: `ضيف ${random(6)}` },
    { type: "changeTopic", turn },
  ];
};

const playerMoves = (table: Table, name: string, random: (count: number) => number): Command[] => {
  const { stage } = table.game;
  const ask = stage?.kind === "round" ? stage.ask.id : "none";
  const at = table.now - random(3000);
  const order = Array.from({ length: random(12) }, () => random(12));
  return [
    { type: "join", name, isReturning: random(2) === 0 },
    { type: "answer", ask, option: random(6), at },
    { type: "answer", ask, option: random(6), at },
    { type: "guess", ask, text: "كبسة", at },
    { type: "arrange", ask, order, at },
    { type: "rate", turn: stage?.id ?? "none", value: 1 + random(10) },
    { type: "leave" },
  ];
};

const checkTable = (table: Table) => {
  const { people, ledger, stage } = table.game;
  const total = people.reduce((sum, { points }) => sum + points, 0);
  const awarded = ledger
    .filter(({ person }) => people.some(({ id }) => id === person))
    .reduce((sum, { points }) => sum + points, 0);
  expect(total).toBeCloseTo(awarded, 5);
  expect(new Set(people.map(({ id }) => id)).size).toBe(people.length);

  const wake = nextWake(table.game);
  if (wake !== null) expect(wake).toBeGreaterThan(table.now);
  if (stage?.kind === "round") expect(stage.no).toBeLessThanOrEqual(stage.total);
  expect(() => table.view("أ")).not.toThrow();
};

const oneMove = (table: Table, random: (count: number) => number) => {
  const name = PHONES[random(PHONES.length)] ?? "أ";
  const doOneOf = (device: string, moves: Command[]) =>
    table.act(device, moves[random(moves.length)] ?? { type: "undo" });
  const byHost = () => doOneOf("host-phone", hostMoves(table, random));
  const byPlayer = () => doOneOf(name, playerMoves(table, name, random));
  const wait = () => table.wait(random(9000));
  const kinds = [
    wait,
    wait,
    () => table.sleep(random(90_000)),
    () => table.drop(name),
    () => table.present.add(name),
    byHost,
    byHost,
    byPlayer,
    byPlayer,
    byPlayer,
  ];
  kinds[random(kinds.length)]?.();
};

describe("any order of moves", () => {
  it.each(Array.from({ length: 40 }, (_, seed) => seed + 1))("keeps the table sound, game %i", seed => {
    const random = randomFrom(seed);
    const table = setTable({ seed, settings: { quizCount: 2, fastCount: 2 } });
    table.join("أ", "ب");
    for (let move = 0; move < MOVES; move += 1) {
      oneMove(table, random);
      table.settle();
      checkTable(table);
    }
  });

  it.each(["quiz", "verse", "fast", "word", "line"] as const)("finishes %s with nobody touching it", segment => {
    const table = setTable({ settings: { quizCount: 3, fastCount: 3 } });
    table.join("أ", "ب");
    table.host({ type: "segment", segment });
    table.host({ type: "startRound" });
    let moments = 0;
    while (table.untilNext()) moments += 1;
    expect(moments).toBeLessThan(200);
    expect(table.game.stage).toMatchObject({ isOver: true });
  });
});
