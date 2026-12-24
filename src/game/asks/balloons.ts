import type { BalloonTopic } from "#content/schema.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, pickOne, shuffle, type Random } from "#game/chance.ts";
import { LANES, POP_POINTS } from "#game/rules.ts";
import type { Ask, Award, Balloon, BalloonsAsk, Context, Game, Refusal } from "#game/types.ts";

const MOST_RIGHT = 8;
const MOST_WRONG = 10;

interface Pace {
  gap: number;
  flight: number;
}

// why: each topic of a round is faster than the one before, so that the last is as exciting as the first.
const PACES: readonly Pace[] = [
  { gap: 1350, flight: 7000 },
  { gap: 1200, flight: 6300 },
  { gap: 1050, flight: 5600 },
];
const SAME_FOR_ALL: Pace = { gap: 1200, flight: 6300 };
const JITTER = 0.25;

// why: a phone's idea of the time is a little off, and a balloon popped at the edge of the sky still counts.
const SLACK_MS = 300;

const wordsFor = ({ right, wrong }: BalloonTopic, random: Random) => {
  // why: with more right words than wrong ones, popping everything in sight would pay.
  const count = Math.min(MOST_RIGHT, right.length, wrong.length);
  const good = shuffle(right, random)
    .slice(0, count)
    .map(word => ({ word, isRight: true }));
  const bad = shuffle(wrong, random)
    .slice(0, MOST_WRONG)
    .map(word => ({ word, isRight: false }));
  // why: the last balloon is always a right one, so there is something to wait for until the end.
  return [...shuffle([...good.slice(1), ...bad], random), ...good.slice(0, 1)];
};

const LANE_NUMBERS = Array.from({ length: LANES }, (_, lane) => lane);

const launched = (topic: BalloonTopic, { gap }: Pace, random: Random) => {
  const sky: Balloon[] = [];
  for (const { word, isRight } of wordsFor(topic, random)) {
    // why: no lane is used twice in a row, so a balloon never covers the one before it.
    const free = LANE_NUMBERS.filter(lane => lane !== sky.at(-1)?.lane);
    const after = Math.round((sky.length + JITTER * random()) * gap);
    sky.push({ word, isRight, lane: pickOne(free, random) ?? 0, after });
  }
  return sky;
};

interface Sky {
  no: number;
  player: string | null;
}

export const newBalloons = (game: Game, { no, player }: Sky, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.balloons, used: game.used.balloons, random });
  if (drawn === null) return null;

  const pace = (player === null ? PACES[Math.min(no, PACES.length - 1)] : null) ?? SAME_FOR_ALL;
  const { flight } = pace;
  const balloons = launched(drawn.item, pace, random);
  const lastsFor = (balloons.at(-1)?.after ?? 0) + flight;
  return {
    used: { ...game.used, balloons: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "balloons",
      id: newId(),
      topic: drawn.item.topic,
      player,
      flight,
      balloons,
      pops: {},
    },
    seconds: lastsFor / 1000,
  };
};

export const isHandedAround = (ask: Ask): ask is BalloonsAsk & { player: string } =>
  ask.kind === "balloons" && ask.player !== null;

const isRightOne = ({ balloons }: BalloonsAsk, place: number) => balloons[place]?.isRight === true;

export const rightBalloons = ({ balloons }: BalloonsAsk) =>
  balloons.flatMap(({ isRight }, place) => (isRight ? [place] : []));

// what: every pop of one person, with what it changed. A wrong one takes nothing from whoever has nothing.
export const popsOf = (ask: BalloonsAsk, person: string | null) => {
  let total = 0;
  return (person === null ? [] : (ask.pops[person] ?? [])).map(balloon => {
    const isRight = isRightOne(ask, balloon);
    // why: the points stop at nothing after each pop and not only at the end, so a right one always adds what it says.
    const points = Math.max(0, total + (isRight ? POP_POINTS : -POP_POINTS)) - total;
    total += points;
    return { balloon, isRight, points };
  });
};

export const hasPoppedAll = (ask: BalloonsAsk, person: string) => {
  const popped = new Set(ask.pops[person]);
  return rightBalloons(ask).every(place => popped.has(place));
};

export const popPoints = (ask: BalloonsAsk, person: string) =>
  popsOf(ask, person).reduce((sum, { points }) => sum + points, 0);

export const balloonAwards = (ask: BalloonsAsk): Award[] =>
  Object.keys(ask.pops)
    .map(person => ({ person, points: popPoints(ask, person) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points);

export interface Pop {
  balloon: number;
  at: number;
}

// what: why this pop does not count, or null when it does. `at` is when the finger landed.
export const popRefusal = (ask: BalloonsAsk, person: string, { balloon: place, at }: Pop): Refusal | null => {
  const balloon = ask.balloons[place];
  if (balloon === undefined) return "movedOn";
  if (hasPoppedAll(ask, person) || ask.pops[person]?.includes(place) === true) return "alreadyAnswered";

  const inAirFor = at - ask.opensAt - balloon.after;
  if (inAirFor < -SLACK_MS) return "tooEarly";
  return inAirFor > ask.flight + SLACK_MS || at > (ask.closedAt ?? ask.endsAt) + SLACK_MS ? "late" : null;
};
