import type { Slot } from "#game/asks/in-turn.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, pickOne, shuffle, type Random } from "#game/chance.ts";
import { FACE_NAMES } from "#game/face-names.ts";
import { stepOf, type Ladder } from "#game/ladder.ts";
import { atTable } from "#game/people.ts";
import { CALL_MS, POTS } from "#game/rules.ts";
import { isSameText } from "#game/same-text.ts";
import type { Context, Game, Head, Person, Popup, Sign } from "#game/types.ts";

const HEADS = 6;
const RIGHT_UNDER_SIGNS = [4, 3, 3];
// why: with more right ones than wrong ones, hitting everybody in sight would pay.
const WRONG_UNDER_EACH = 4;

interface Pace {
  gap: number;
  lasts: number;
}

const PACES: Ladder<Pace> = {
  mixed: [
    { gap: 900, lasts: 1800 },
    { gap: 780, lasts: 1550 },
    { gap: 660, lasts: 1300 },
  ],
  easy: [
    { gap: 1200, lasts: 2400 },
    { gap: 1100, lasts: 2200 },
    { gap: 1000, lasts: 2000 },
  ],
  medium: [
    { gap: 780, lasts: 1550 },
    { gap: 720, lasts: 1430 },
    { gap: 660, lasts: 1300 },
  ],
  hard: [
    { gap: 620, lasts: 1200 },
    { gap: 570, lasts: 1100 },
    { gap: 520, lasts: 1000 },
  ],
};
// why: when one phone goes around it is as fast for everyone, whoever came first.
const IN_TURN = 1;
const JITTER = 0.25;
const REST_MS = 250;

const numbers = (count: number) => Array.from({ length: count }, (_, number) => number);

// why: everyone is hit once before anybody is hit again, and chance only sets the order.
const drawSigned = (game: Game, random: Random) => {
  const people = atTable(game);
  const signed: Person[] = [];
  let used = game.used.signs;
  while (signed.length < RIGHT_UNDER_SIGNS.length) {
    const looks = new Set(signed.map(({ face }) => face));
    const drawn = drawFresh({ items: people, used, prefer: ({ face }) => !looks.has(face), random });
    if (drawn === null || looks.has(drawn.item.face)) break;
    signed.push(drawn.item);
    used = drawn.used;
  }
  return { signed, used };
};

// why: a sign shows a name, so a character called the same as somebody here would be a second right one that takes points.
const charactersBeside = (people: Person[]): Head[] =>
  [...FACE_NAMES.entries()]
    .filter(([, called]) => people.every(({ name }) => !isSameText(name, called)))
    .map(([face]) => ({ person: null, name: null, face }));

// what: those on the signs, then others from the table, then characters that nobody took. No two of them look alike.
const headsAround = (game: Game, signed: Person[], random: Random) => {
  const others = shuffle(atTable(game), random);
  const everyone = [...signed, ...others].map(({ id, name, face }): Head => ({ person: id, name, face }));
  const characters = shuffle(charactersBeside(others), random);
  const heads: Head[] = [];
  for (const head of [...everyone, ...characters]) {
    if (heads.length < HEADS && heads.every(({ face }) => face !== head.face)) heads.push(head);
  }
  return heads;
};

const rightOnesAmong = (right: number, isLast: boolean, random: Random) => {
  const own = Array.from({ length: right }, () => true);
  const wrong = Array.from({ length: WRONG_UNDER_EACH }, () => false);
  // why: the last one on a board is always a right one, so there is something to wait for until the end.
  return isLast ? [...shuffle([...own.slice(1), ...wrong], random), true] : shuffle([...own, ...wrong], random);
};

const freePot = (targets: Popup[], after: number, lasts: number, random: Random) => {
  const busy = new Set(targets.filter(up => up.after + lasts + REST_MS > after).map(({ pot }) => pot));
  const free = numbers(POTS).filter(pot => !busy.has(pot));
  return pickOne(free, random) ?? 0;
};

const boardWith = (heads: Head[], order: number[], { gap, lasts }: Pace, random: Random) => {
  const signs: Sign[] = [];
  const targets: Popup[] = [];
  const rights = shuffle(RIGHT_UNDER_SIGNS, random);
  for (const [place, head] of order.entries()) {
    const from = place === 0 ? 0 : (targets.at(-1)?.after ?? 0) + lasts + REST_MS;
    signs.push({ head, from });
    for (const [no, isRight] of rightOnesAmong(rights[place] ?? 0, place === order.length - 1, random).entries()) {
      const after = Math.round(from + CALL_MS + (no + JITTER * random()) * gap);
      const others = numbers(heads.length).filter(other => other !== head && other !== targets.at(-1)?.head);
      const who = isRight ? head : (pickOne(others, random) ?? head);
      targets.push({ isRight, after, head: who, pot: freePot(targets, after, lasts, random) });
    }
  }
  return { signs, targets };
};

export const newWhack = (game: Game, { no, player, isTurn }: Slot, { random, newId }: Context): NewAsk | null => {
  const { signed, used } = drawSigned(game, random);
  if (signed.length === 0) return null;

  const pace = stepOf(PACES, game.settings.level, isTurn ? IN_TURN : no);
  const heads = headsAround(game, signed, random);
  const places = numbers(RIGHT_UNDER_SIGNS.length);
  // why: a table that fills the signs has its order from the lap, and in a smaller one everyone is on every board.
  const order = signed.length < places.length ? shuffle(places, random) : places;
  const { signs, targets } = boardWith(heads, order, pace, random);
  const { lasts } = pace;
  return {
    used: { ...game.used, signs: used },
    ask: { ...UNTIMED, kind: "whack", id: newId(), player, lasts, heads, signs, targets, hits: {} },
    seconds: ((targets.at(-1)?.after ?? 0) + lasts) / 1000,
  };
};

// what: how often each of them was hit, by everyone together.
export const beatenIn = ({
  heads,
  targets,
  hits,
}: {
  heads: Head[];
  targets: Popup[];
  hits: Record<string, number[]>;
}) => {
  const hitHeads = Object.values(hits).flatMap(places => places.map(place => targets[place]?.head));
  return heads.map((_, head) => hitHeads.filter(hitHead => hitHead === head).length);
};
