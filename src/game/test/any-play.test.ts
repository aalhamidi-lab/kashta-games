import { describe, expect, it } from "vitest";

import { isHandedAround } from "#game/asks/in-turn.ts";
import { isUntold } from "#game/asks/mates.ts";
import {
  isPartyStage,
  isScored,
  keyFor,
  LEAST_SURE,
  LETTERS,
  nextWake,
  SEGMENTS,
  SURE_POINTS,
  type Command,
  type Segment,
} from "#game/index.ts";
import { waitingIn } from "#game/lap.ts";
import { partyMove } from "#game/test/party.ts";
import { rightLetters, rightOrder, setTable, type Table } from "#game/test/table.ts";
import type { Titles } from "#game/titles-types.ts";
import type {
  Ask,
  ChoiceAsk,
  ClueAsk,
  DishAsk,
  HuntAsk,
  LandAsk,
  RecallAsk,
  Round,
  SearchAsk,
  SureAsk,
} from "#game/types.ts";

const PHONES = ["أ", "ب", "ج", "د"];
const LAP_SEGMENTS: Segment[] = ["talk", "story", "wisdom", "poll", "taboo", "tale", "mates"];
const MOVES = 400;
const GAMES = Array.from({ length: 60 }, (_, place) => place + 1);
// why: chance reaches some segments in one game out of sixty, so finding them all takes many more games.
const MANY_GAMES = Array.from({ length: 400 }, (_, place) => place + 1);

const randomFrom = (seed: number) => {
  const state = { value: seed * 7919 + 13 };
  return (count: number) => {
    state.value = (state.value * 48_271 + 11) % 2_147_483_647;
    return state.value % count;
  };
};

const calledOn = ({ game: { stage } }: Table) => {
  if (stage?.kind === "turn" || stage?.kind === "taboo") return stage.speaker;
  return stage?.kind === "tale" ? stage.teller : "none";
};

const hostMoves = (table: Table, random: (count: number) => number): Command[] => {
  const { stage, people } = table.game;
  const person = people[random(people.length || 1)]?.id ?? "nobody";
  const round = stage?.kind === "turn" ? stage.round : stage;
  const ask = round?.kind === "round" ? round.ask.id : "none";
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
    { type: "stopRound", round: round?.id ?? turn },
    { type: "resume", segment: LAP_SEGMENTS[random(LAP_SEGMENTS.length)] ?? "talk" },
    { type: "excuse", segment: LAP_SEGMENTS[random(LAP_SEGMENTS.length)] ?? "talk", person },
    { type: "miss", stage: turn, person: calledOn(table) },
    { type: "award", person, ask },
    { type: "passTurn", ask },
    { type: "raise", ask, person, isUp: random(2) === 0 },
    { type: "undo" },
    { type: "unseat", person },
    { type: "rename", person, name: "اسم جديد" },
    { type: "name", name: "اسمي" },
    { type: "seat", name: `ضيف ${random(6)}` },
    { type: "way", isOnePhone: random(3) > 0 },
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
    { type: "tell", ask, option: random(6) },
    { type: "sure", ask, points: SURE_POINTS[random(SURE_POINTS.length)] ?? LEAST_SURE, at },
    { type: "same", ask, isMe: random(2) === 0, at },
    { type: "guess", ask, text: "كبسة", at },
    { type: "arrange", ask, order, at },
    { type: "letter", ask, letter: LETTERS[random(LETTERS.length)] ?? "ا", at },
    { type: "hit", ask, target: random(24), at },
    { type: "locate", ask, country: random(2) === 0 ? "EG" : "nowhere", at },
    { type: "recall", ask, options: order, at },
    { type: "openBox", evening: stage?.id ?? "none", box: random(3) },
    { type: "rate", turn: stage?.id ?? "none", value: 1 + random(10) },
    { type: "review", evening: stage?.id ?? "none", score: 1 + random(10), best: "quiz" },
    { type: "openCard", game: stage?.id ?? "none", person: "id1" },
    { type: "vote", game: stage?.id ?? "none", person: "id1", suspect: "id2" },
    { type: "guessTopic", game: stage?.id ?? "none", option: random(6) },
    { type: "banWord", game: stage?.id ?? "none", card: "none", at },
    { type: "decline", stage: stage?.id ?? "none", person: calledOn(table) },
    { type: "leave" },
  ];
};

const upNow = ({ targets, opensAt, lasts }: HuntAsk, now: number, isRight: boolean) => {
  const place = targets.findIndex(target => {
    const upFor = now - opensAt - target.after;
    return target.isRight === isRight && upFor >= 0 && upFor <= lasts;
  });
  return Math.max(0, place);
};

const optionOrSure = (ask: ChoiceAsk | SureAsk, isRight: boolean, random: (count: number) => number) => {
  if (ask.kind === "sure" && ask.step !== "out") return { type: "sure", points: random(2) === 0 ? 20 : 10 } as const;
  return { type: "answer", option: isRight ? (ask.right ?? 0) : random(ask.options.length) } as const;
};

const letterFor = ({ word, tries }: DishAsk, isRight: boolean) => {
  const keys = new Set(Array.from(word, keyFor));
  return LETTERS.find(key => keys.has(key) === isRight && !tries.some(({ letter }) => letter === key)) ?? "ا";
};

const newerAnswer = (ask: LandAsk | ClueAsk | RecallAsk, isRight: boolean, random: (count: number) => number) => {
  if (ask.kind === "land") {
    return { type: "arrange", order: isRight ? rightLetters(ask) : rightLetters(ask).reverse() } as const;
  }
  if (ask.kind === "recall") return { type: "recall", options: isRight ? ask.seen : [0, 1, 2] } as const;
  return { type: "answer", option: isRight ? (ask.right ?? 0) : random(ask.options.length) } as const;
};

const lineOn = ({ words }: SearchAsk, isRight: boolean, random: (count: number) => number) => {
  const cells = words[random(words.length)]?.cells ?? [];
  return { from: cells.at(0) ?? 0, to: isRight ? (cells.at(-1) ?? 0) : 0 };
};

// what: an answer to what is on stage, right about half of the time.
const answerTo = ({ game: { stage }, now }: Table, random: (count: number) => number): Command => {
  if (stage?.kind !== "round") return { type: "leave" };
  const { ask } = stage;
  const isRight = random(2) === 0;
  const base = { ask: ask.id, at: now };
  switch (ask.kind) {
    case "word":
      return { ...base, type: "guess", text: isRight ? ask.word : "كبسة" };
    case "dish":
      return { ...base, type: "letter", letter: letterFor(ask, isRight) };
    case "balloons":
    case "whack":
      return { ...base, type: "hit", target: upNow(ask, now, isRight) };
    case "search":
      return { ...base, type: "trace", ...lineOn(ask, isRight, random) };
    case "globe":
      return { ...base, type: "locate", country: isRight ? ask.country : "JP" };
    case "sure":
    case "choice":
      return { ...base, ...optionOrSure(ask, isRight, random) };
    case "mates":
      return { ...base, type: "answer", option: isRight ? 0 : 1 };
    case "same":
      return { ...base, type: "same", isMe: isRight };
    case "line":
      return { ...base, type: "arrange", order: isRight ? rightOrder(ask) : rightOrder(ask).reverse() };
    case "land":
    case "clue":
    case "recall":
      return { ...base, ...newerAnswer(ask, isRight, random) };
  }
};

interface Mover {
  name: string;
  random: (count: number) => number;
}

const moveOnAsk = (table: Table, ask: Ask, { name, random }: Mover): [device: string, command: Command] => {
  if (isUntold(ask)) return ["host-phone", { type: "tell", ask: ask.id, option: random(2) }];
  if (ask.isRevealed) return ["host-phone", { type: "next", ask: ask.id }];
  const cook = ask.kind === "dish" ? table.game.people.find(({ id }) => id === ask.cook) : undefined;
  return [cook === undefined ? name : (cook.device ?? "host-phone"), answerTo(table, random)];
};

const closingMove = (evening: string, name: string, random: (count: number) => number): [string, Command] => {
  if (random(3) === 0) return [random(2) === 0 ? name : "host-phone", { type: "openBox", evening, box: random(3) }];
  return random(4) === 0
    ? ["host-phone", { type: "segment", segment: SEGMENTS[random(SEGMENTS.length)] ?? "idle" }]
    : [name, { type: "review", evening, score: 1 + random(10), best: "quiz" }];
};

const titlesMove = ({ id, isOut }: Titles, random: (count: number) => number): Command =>
  isOut
    ? { type: "segment", segment: SEGMENTS[random(SEGMENTS.length)] ?? "idle" }
    : { type: "showTitles", titles: id };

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
  if (stage.kind === "round") return moveOnAsk(table, stage.ask, { name, random });
  if (stage.kind === "closing") return closingMove(stage.id, name, random);
  if (isPartyStage(stage)) return partyMove(table, stage, random);
  if (stage.kind === "titles") return ["host-phone", titlesMove(stage, random)];
  if (stage.phase === "rating") return [name, { type: "rate", turn: stage.id, value: 1 + random(10) }];
  const goOn: Command =
    stage.round === null ? { type: "draw", after: stage.id } : { type: "next", ask: stage.round.ask.id };
  const steps = {
    ready: { type: "begin", turn: stage.id },
    talking: { type: "finish", turn: stage.id },
    done: goOn,
  } as const;
  return ["host-phone", steps[stage.phase]];
};

const hasGivenPoints = ({ game: { stage } }: Table) => {
  if (stage?.kind === "round") return stage.ask.awards.length > 0;
  if (isPartyStage(stage)) return Object.keys(stage.gains).length > 0;
  return stage?.kind === "turn" && stage.score !== null;
};

const checkTurns = ({ queue, gains, no, total, ask, boards }: Round, here: string[]) => {
  if (!isHandedAround(ask)) return;
  const { player, isRevealed } = ask;
  // why: a question for someone who has left keeps everyone else waiting.
  if (!isRevealed) expect(here).toContain(player);
  const known = new Set([player, ...Object.keys(gains), ...queue]);
  expect(here.filter(id => !known.has(id))).toEqual([]);
  expect(queue.filter(id => id === player || !here.includes(id))).toEqual([]);
  expect(new Set(queue).size).toBe(queue.length);
  // why: whoever plays alone goes on for a whole round, and nobody waits in between.
  if (boards > 0) expect(total).toBeGreaterThanOrEqual(no + queue.length);
  else if (here.length > 1 || queue.length > 0) expect(total).toBe(no + queue.length);
  else expect(total).toBeGreaterThanOrEqual(no);
};

const checkStage = ({ stage }: Table["game"], here: string[]) => {
  if (stage?.kind !== "round") return;
  expect(stage.no).toBeLessThanOrEqual(stage.total);
  // why: a lap that was cut ends with its results, also when nobody is left to play the rest of it.
  if (stage.isOver) return;
  expect(stage.no).toBeGreaterThan(0);
  checkTurns(stage, here);
};

const checkTable = (table: Table) => {
  const { people, ledger } = table.game;
  const total = people.reduce((sum, { points }) => sum + points, 0);
  const awarded = ledger
    .filter(({ person, lap }) => lap === undefined && people.some(({ id }) => id === person))
    .reduce((sum, { points }) => sum + points, 0);
  expect(total).toBeCloseTo(awarded, 5);
  expect(new Set(people.map(({ id }) => id)).size).toBe(people.length);

  // why: points that wait for nobody any more have to count, and points that count are never taken back by a cut.
  for (const { lap } of ledger) if (lap !== undefined) expect(waitingIn(table.game, lap)).not.toEqual([]);

  const here = people.filter(({ isGone }) => !isGone);
  for (const deck of ["hello", "talk", "story", "wisdom", "poll", "kind"] as const) {
    const had = here.map(({ parts }) => parts[deck]);
    if (had.length > 0) expect(Math.max(...had) - Math.min(...had)).toBeLessThanOrEqual(1);
  }

  const wake = nextWake(table.game);
  if (wake !== null) expect(wake).toBeGreaterThan(table.now);
  checkStage(
    table.game,
    here.map(({ id }) => id)
  );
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
    for (const seed of MANY_GAMES) {
      playAnyhow(seed, table => {
        if (hasGivenPoints(table)) paid.add(table.game.segment);
      });
    }
    expect(SEGMENTS.filter(segment => paid.has(segment))).toEqual(SEGMENTS.filter(isScored));
  });

  it.each(["quiz", "verse", "fast", "sure", "word", "dish", "line", "balloons", "whack", "globe", "search"] as const)(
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
