import { drawFresh, shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import type { Bomb } from "#game/party-types.ts";
import { atTable, award, personAt, withoutEmptySeats } from "#game/people.ts";
import {
  BOMBS_PER_ROUND,
  FROZEN_MS,
  FUSE_SECONDS,
  LEAST_HOLD_MS,
  MOST_EXTRA_MS,
  PASS_POINTS,
  SAFE_POINTS,
  SETTLE_MS,
} from "#game/rules.ts";
import { tapTime } from "#game/tap-time.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";

const onStage = (game: Game, stage: Bomb, change: Partial<Bomb>): Game => ({ ...game, stage: { ...stage, ...change } });

const hereIn = (game: Game, order: string[]) => order.filter(id => personAt(game, id) !== undefined);

// what: whoever is next in the ring and still at the table.
const nextAfter = (game: Game, { order }: Bomb, person: string) => {
  const place = order.indexOf(person);
  const ring = [...order.slice(place + 1), ...order.slice(0, place)];
  return hereIn(game, ring)[0] ?? null;
};

const ringNow = (game: Game, order: string[]) => {
  const here = hereIn(game, order);
  // why: whoever sat down after the last bomb has a place in the ring of this one.
  const late = atTable(game).filter(({ id }) => !order.includes(id));
  return [...here, ...late.map(({ id }) => id)];
};

export const startBomb = (game: Game, context: Context): Outcome => {
  const table = withoutEmptySeats(game);
  const order = shuffle(
    atTable(table).map(({ id }) => id),
    context.random
  );
  const [holder] = order;
  if (holder === undefined || order.length < 2) return "needsTwoPlayers";
  if (context.bank.bombs.length === 0) return "nothingLeft";
  const stage: Bomb = {
    kind: "bomb",
    id: context.newId(),
    step: "ready",
    no: 1,
    total: BOMBS_PER_ROUND,
    order,
    holder,
    turn: 0,
    question: null,
    picked: null,
    thawsAt: null,
    explodesAt: null,
    latestAt: null,
    passes: {},
    lost: [],
    gains: {},
  };
  return { ...table, stage };
};

const withQuestion = (game: Game, stage: Bomb, { bank, random }: Context): Game => {
  const drawn = drawFresh({ items: bank.bombs, used: game.used.bombs, level: game.settings.level, random });
  if (drawn === null) return onStage(game, stage, { step: "over", question: null, explodesAt: null });
  const { id, text, answer, wrong } = drawn.item;
  const options = shuffle([answer, ...wrong], random);
  const question = { id, text, options, right: options.indexOf(answer) };
  return onStage({ ...game, used: { ...game.used, bombs: drawn.used } }, stage, {
    turn: stage.turn + 1,
    question,
    picked: null,
    thawsAt: null,
  });
};

const light = (game: Game, stage: Bomb, context: Context): Game => {
  const [least, most] = FUSE_SECONDS;
  const seconds = least + context.random() * (most - least);
  const explodesAt = context.now + Math.round(seconds * 1000);
  const lit: Bomb = { ...stage, step: "burning", explodesAt, latestAt: explodesAt + MOST_EXTRA_MS, passes: {} };
  return withQuestion(notePlayed(game, "bomb", context), lit, context);
};

const passTo = (game: Game, stage: Bomb, holder: string, context: Context): Game => {
  // why: nobody loses to a bomb that reached them a moment ago.
  const wanted = Math.max(stage.explodesAt ?? 0, context.now + LEAST_HOLD_MS);
  const explodesAt = Math.min(wanted, stage.latestAt ?? wanted);
  return withQuestion(game, { ...stage, holder, explodesAt }, context);
};

interface Answer {
  turn: number;
  option: number;
  at: number;
}

export const answerBomb = (game: Game, stage: Bomb, { turn, option, at }: Answer, context: Context): Outcome => {
  const { step, question, holder, explodesAt, passes } = stage;
  if (step === "boom") return "boomed";
  if (step !== "burning" || question === null || turn !== stage.turn) return "movedOn";
  if (stage.thawsAt !== null || option >= question.options.length) return "movedOn";
  if (explodesAt !== null && tapTime(at, context.now) > explodesAt) return "boomed";
  // why: a wrong press costs time and brings another question, so pressing at random never gets rid of the bomb.
  if (option !== question.right) return onStage(game, stage, { picked: option, thawsAt: context.now + FROZEN_MS });
  const next = nextAfter(game, stage, holder);
  if (next === null) return "movedOn";
  return passTo(game, { ...stage, passes: { ...passes, [holder]: (passes[holder] ?? 0) + 1 } }, next, context);
};

// what: the host moves it on, with no points, from somebody who has stepped away.
export const passBomb = (game: Game, stage: Bomb, turn: number, context: Context): Outcome => {
  const next = nextAfter(game, stage, stage.holder);
  if (next === null || turn !== stage.turn) return "movedOn";
  // why: whoever was wrong has to wait it out, also where the host's button is within reach.
  if (stage.thawsAt !== null) return "movedOn";
  if (stage.step === "ready") return onStage(game, stage, { holder: next });
  return stage.step === "burning" ? passTo(game, stage, next, context) : "movedOn";
};

export const bombPoints = ({ holder, passes }: Pick<Bomb, "holder" | "passes">, person: string) =>
  (passes[person] ?? 0) * PASS_POINTS + (person === holder ? 0 : SAFE_POINTS);

const awardsOf = (game: Game, stage: Bomb): Award[] =>
  hereIn(game, stage.order)
    .map(person => ({ person, points: bombPoints(stage, person) }))
    .filter(({ points }) => points > 0);

const explode = (game: Game, stage: Bomb): Game => {
  const lost = [...stage.lost, stage.holder];
  const boom: Bomb = { ...stage, step: "boom", explodesAt: null, thawsAt: null, lost };
  return award({ ...game, stage: boom }, awardsOf(game, boom));
};

const over = (game: Game, stage: Bomb): Game =>
  onStage(game, stage, { step: "over", question: null, picked: null, explodesAt: null, thawsAt: null });

const nextBomb = (game: Game, stage: Bomb): Game => {
  const order = ringNow(game, stage.order);
  const holder = nextAfter(game, stage, stage.holder) ?? order[0];
  if (stage.no >= stage.total || order.length < 2 || holder === undefined) return over(game, stage);
  return onStage(game, stage, { step: "ready", no: stage.no + 1, order, holder, question: null, picked: null });
};

export const pushBomb = (game: Game, stage: Bomb, context: Context): Outcome => {
  if (stage.step === "ready") return light(game, stage, context);
  return stage.step === "boom" ? nextBomb(game, stage) : "movedOn";
};

export const stopBomb = (game: Game, stage: Bomb): Game => {
  const hasBegun = stage.lost.length > 0;
  return hasBegun ? over(game, stage) : { ...game, stage: null };
};

export const stepBomb = (game: Game, stage: Bomb, context: Context): Game => {
  const { step, order, holder, thawsAt, explodesAt } = stage;
  if (step === "boom" || step === "over") return game;
  if (hereIn(game, order).length < 2) return stopBomb(game, stage);
  if (explodesAt !== null && context.now >= explodesAt + SETTLE_MS && personAt(game, holder) !== undefined) {
    return explode(game, stage);
  }
  if (personAt(game, holder) === undefined) {
    const next = nextAfter(game, stage, holder) ?? holder;
    return step === "ready" ? onStage(game, stage, { holder: next }) : passTo(game, stage, next, context);
  }
  return thawsAt !== null && context.now >= thawsAt ? withQuestion(game, stage, context) : game;
};

export const bombWake = ({ explodesAt, thawsAt }: Bomb) => {
  if (explodesAt === null) return null;
  return Math.min(explodesAt + SETTLE_MS, thawsAt ?? Infinity);
};
