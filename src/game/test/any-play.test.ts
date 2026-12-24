import { describe, expect, it } from "vitest";

import { isScored, nextWake, SEGMENTS, type Command, type Segment } from "#game/index.ts";
import { rightOrder, setTable, type Table } from "#game/test/table.ts";
import type { BalloonsAsk, Round } from "#game/types.ts";

const PHONES = ["أ", "ب", "ج", "د"];
const MOVES = 400;
const GAMES = Array.from({ length: 40 }, (_, place) => place + 1);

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
    { type: "award", person, ask },
    { type: "passTurn", ask },
    { type: "undo" },
    { type: "unseat", person },
    { type: "seat", name: `ضيف ${random(6)}` },
    { type: "changeTopic", turn },
    { type: "showMarks", evening: turn },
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
    { type: "pop", ask, balloon: random(20), at },
    { type: "rate", turn: stage?.id ?? "none", value: 1 + random(10) },
    { type: "review", evening: stage?.id ?? "none", score: 1 + random(10), best: "quiz" },
    { type: "leave" },
  ];
};

// what: an answer to what is on stage, right about half of the time.
const answerTo = ({ game: { stage }, now }: Table, random: (count: number) => number): Command => {
  if (stage?.kind !== "round") return { type: "leave" };
  const { ask } = stage;
  const isRight = random(2) === 0;
  if (ask.kind === "word") return { type: "guess", ask: ask.id, text: isRight ? ask.word : "كبسة", at: now };
  if (ask.kind === "balloons") {
    const inAir = ask.balloons.findIndex(balloon => {
      const upFor = now - ask.opensAt - balloon.after;
      return balloon.isRight === isRight && upFor >= 0 && upFor <= ask.flight;
    });
    return { type: "pop", ask: ask.id, balloon: Math.max(0, inAir), at: now };
  }
  if (ask.kind === "choice") {
    return { type: "answer", ask: ask.id, option: isRight ? (ask.right ?? 0) : random(ask.options.length), at: now };
  }
  const order = rightOrder(ask);
  return { type: "arrange", ask: ask.id, order: isRight ? order : [...order].reverse(), at: now };
};

// why: moves picked blindly are nearly always too late or refused, and then no game ever gets as far as points.
const fittingMove = (table: Table, random: (count: number) => number): [device: string, command: Command] => {
  const { stage, segment } = table.game;
  const name = PHONES[random(PHONES.length)] ?? "أ";
  if (stage === null) {
    const opening: Command[] = [
      { type: "segment", segment: SEGMENTS[random(SEGMENTS.length)] ?? "idle" },
      { type: "startRound" },
      { type: "draw", after: null },
    ];
    return ["host-phone", opening[segment === "idle" ? 0 : random(opening.length)] ?? { type: "startRound" }];
  }
  if (stage.kind === "round") {
    return stage.ask.isRevealed ? ["host-phone", { type: "next", ask: stage.ask.id }] : [name, answerTo(table, random)];
  }
  if (stage.kind === "closing") {
    const isEnough = random(4) === 0;
    return isEnough
      ? ["host-phone", { type: "segment", segment: SEGMENTS[random(SEGMENTS.length)] ?? "idle" }]
      : [name, { type: "review", evening: stage.id, score: 1 + random(10), best: "quiz" }];
  }
  if (stage.phase === "rating") return [name, { type: "rate", turn: stage.id, value: 1 + random(10) }];
  const steps = {
    ready: { type: "begin", turn: stage.id },
    talking: { type: "finish", turn: stage.id },
    done: { type: "draw", after: stage.id },
  } as const;
  return ["host-phone", steps[stage.phase]];
};

const hasGivenPoints = ({ game: { stage } }: Table) => {
  if (stage?.kind === "round") return stage.ask.awards.length > 0;
  return stage?.kind === "turn" && stage.average !== null;
};

const checkTurns = ({ queue, gains, no, total }: Round, { player, isRevealed }: BalloonsAsk, here: string[]) => {
  if (player === null) return;
  // why: balloons that fly for someone who has left keep everyone else waiting.
  if (!isRevealed) expect(here).toContain(player);
  const known = new Set([player, ...Object.keys(gains), ...queue]);
  expect(here.filter(id => !known.has(id))).toEqual([]);
  expect(queue.filter(id => id === player || !here.includes(id))).toEqual([]);
  expect(new Set(queue).size).toBe(queue.length);
  expect(total).toBe(no + queue.length);
};

const checkTable = (table: Table) => {
  const { people, ledger, stage } = table.game;
  const total = people.reduce((sum, { points }) => sum + points, 0);
  const awarded = ledger
    .filter(({ person }) => people.some(({ id }) => id === person))
    .reduce((sum, { points }) => sum + points, 0);
  expect(total).toBeCloseTo(awarded, 5);
  expect(new Set(people.map(({ id }) => id)).size).toBe(people.length);

  const here = people.filter(({ isGone }) => !isGone);
  for (const deck of ["talk", "story", "wisdom", "kind"] as const) {
    const had = here.map(({ parts }) => parts[deck]);
    if (had.length > 0) expect(Math.max(...had) - Math.min(...had)).toBeLessThanOrEqual(1);
  }

  const wake = nextWake(table.game);
  if (wake !== null) expect(wake).toBeGreaterThan(table.now);
  if (stage?.kind === "round") {
    expect(stage.no).toBeGreaterThan(0);
    expect(stage.no).toBeLessThanOrEqual(stage.total);
  }
  if (stage?.kind === "round" && !stage.isOver && stage.ask.kind === "balloons") {
    checkTurns(
      stage,
      stage.ask,
      here.map(({ id }) => id)
    );
  }
  expect(() => table.view("أ")).not.toThrow();
};

const oneMove = (table: Table, random: (count: number) => number) => {
  const name = PHONES[random(PHONES.length)] ?? "أ";
  const doOneOf = (device: string, moves: Command[]) =>
    table.act(device, moves[random(moves.length)] ?? { type: "undo" });
  const byHost = () => doOneOf("host-phone", hostMoves(table, random));
  const byPlayer = () => doOneOf(name, playerMoves(table, name, random));
  const byWhoeverFits = () => table.act(...fittingMove(table, random));
  const kinds = [
    byWhoeverFits,
    byWhoeverFits,
    byWhoeverFits,
    byWhoeverFits,
    byWhoeverFits,
    () => table.wait(random(2000)),
    () => table.wait(random(9000)),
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

const playAnyhow = (seed: number, look: (table: Table) => void) => {
  const random = randomFrom(seed);
  const table = setTable({ seed, settings: { quizCount: 2, fastCount: 2 } });
  table.join("أ", "ب");
  for (let move = 0; move < MOVES; move += 1) {
    oneMove(table, random);
    table.settle();
    look(table);
  }
};

describe("any order of moves", () => {
  it.each(GAMES)("keeps the table sound, game %i", seed => {
    playAnyhow(seed, checkTable);
  });

  it("gives points in every segment that promises them, and in no other", () => {
    const paid = new Set<Segment>();
    for (const seed of GAMES) {
      playAnyhow(seed, table => {
        if (hasGivenPoints(table)) paid.add(table.game.segment);
      });
    }
    expect(SEGMENTS.filter(segment => paid.has(segment))).toEqual(SEGMENTS.filter(isScored));
  });

  it.each(["quiz", "verse", "fast", "word", "line", "balloons"] as const)(
    "finishes %s with nobody touching it",
    segment => {
      const table = setTable({ settings: { quizCount: 3, fastCount: 3 } });
      table.join("أ", "ب");
      table.host({ type: "segment", segment });
      table.host({ type: "startRound" });
      let moments = 0;
      while (table.untilNext()) moments += 1;
      expect(moments).toBeLessThan(200);
      expect(table.game.stage).toMatchObject({ isOver: true });
    }
  );
});
