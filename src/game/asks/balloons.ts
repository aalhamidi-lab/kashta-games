import type { BalloonTopic } from "#content/schema.ts";
import type { Slot } from "#game/asks/in-turn.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, pickOne, shuffle, type Random } from "#game/chance.ts";
import { stepOf, type Ladder } from "#game/ladder.ts";
import { LANES } from "#game/rules.ts";
import type { Balloon, Context, Game } from "#game/types.ts";

const MOST_RIGHT = 8;
const MOST_WRONG = 10;

interface Pace {
  gap: number;
  flight: number;
}

// why: each topic of a round is faster than the one before, so that the last is as exciting as the first.
const PACES: Ladder<Pace> = {
  mixed: [
    { gap: 1350, flight: 7000 },
    { gap: 1200, flight: 6300 },
    { gap: 1050, flight: 5600 },
  ],
  easy: [
    { gap: 1650, flight: 8500 },
    { gap: 1550, flight: 8000 },
    { gap: 1450, flight: 7500 },
  ],
  medium: [
    { gap: 1200, flight: 6300 },
    { gap: 1125, flight: 5900 },
    { gap: 1050, flight: 5600 },
  ],
  hard: [
    { gap: 1000, flight: 5200 },
    { gap: 900, flight: 4700 },
    { gap: 800, flight: 4200 },
  ],
};
// why: when one phone goes around it is as fast for everyone, whoever came first.
const IN_TURN = 1;
const JITTER = 0.25;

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

export const newBalloons = (game: Game, slot: Slot, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.balloons, used: game.used.balloons, level: game.settings.level, random });
  if (drawn === null) return null;

  const { no, player, isTurn } = slot;
  const pace = stepOf(PACES, game.settings.level, isTurn ? IN_TURN : no);
  const targets = launched(drawn.item, pace, random);
  const { flight: lasts } = pace;
  return {
    used: { ...game.used, balloons: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "balloons",
      id: newId(),
      topic: drawn.item.topic,
      player,
      lasts,
      targets,
      hits: {},
    },
    seconds: ((targets.at(-1)?.after ?? 0) + lasts) / 1000,
  };
};
