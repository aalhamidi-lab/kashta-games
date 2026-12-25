import type { Anchor } from "#web/globe/anchor.ts";
import { SMALL, WIDEST_HALO } from "#web/globe/halo.ts";
import type { Frame, Spot } from "#web/globe/sphere.ts";

export interface Pin {
  anchor: Anchor;
  size: Frame;
  // what: the name of the answer, the faces of whoever found it, or the faces on another country.
  holds: "answer" | "found" | "missed";
}

type Placed = Pick<Pin, "anchor" | "size">;

interface Box extends Frame, Spot {}

// why: they are for the whole of a thing, so that a television and a phone come to the same picture.
const HIDES_PIN = 100;
const HIDES_ANSWER = 80;
const HIDES_COUNTRY = 10;
const PUSHED = 40;
const FARTHER = 6;

const LEAST_COUNTRY = 14;
const GAP = 3;
const ARROW = 0.24;
const RIM = 5;
const ROUNDS = 3;

const UP_AND_DOWN = [
  [0, -1],
  [0, 1],
] as const;
const AROUND = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 0.5],
  [-1, 0.5],
  [1, -0.5],
  [-1, -0.5],
  [0.7, 1],
  [-0.7, 1],
  [0.7, -1],
  [-0.7, -1],
] as const;
const STEPS_OUT = [0, 0.4];
const ALONG_EDGE = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 3, -3];
const STEPS_IN = [0, 1];

const areaOf = ({ width, height }: Frame) => width * height;

const shared = (one: number, other: number, away: number) =>
  Math.max(0, Math.min(one, other, (one + other) / 2 - Math.abs(away)));

const overlap = (one: Box, other: Box) =>
  shared(one.width, other.width, one.x - other.x) * shared(one.height, other.height, one.y - other.y);

const roomFor = (frame: Frame, size: Frame) => ({
  x: Math.max(0, (frame.width - size.width) / 2 - RIM),
  y: Math.max(0, (frame.height - size.height) / 2 - RIM),
});

const kept = (value: number, room: number) => Math.min(Math.max(value, -room), room);

// why: a country out of the picture has its pin at the edge, on the straight way there.
const startOf = ({ anchor: { at, isFar }, size }: Placed, frame: Frame): Spot => {
  if (!isFar) return at;
  const room = roomFor(frame, size);
  const share = Math.min(1, room.x / (Math.abs(at.x) || 1), room.y / (Math.abs(at.y) || 1));
  return { x: at.x * share, y: at.y * share };
};

export const standsAt = (pin: Placed, aside: Spot, frame: Frame): Spot => {
  const start = startOf(pin, frame);
  const room = roomFor(frame, pin.size);
  return { x: kept(start.x + aside.x, room.x), y: kept(start.y + aside.y, room.y) };
};

const gapOf = ({ anchor: { reach }, size, holds }: Pin) => {
  if (holds === "missed") return (reach < SMALL ? WIDEST_HALO : reach * 0.5) + GAP;
  return Math.max(WIDEST_HALO, reach) + (holds === "answer" ? size.height * ARROW : 0);
};

interface Choice {
  aside: Spot;
  cost: number;
}

const besideCountry = (pin: Pin): Choice[] => {
  const { width, height } = pin.size;
  const gap = gapOf(pin);
  if (pin.holds === "answer")
    return UP_AND_DOWN.map(([, down]) => ({ aside: { x: 0, y: down * (height / 2 + gap) }, cost: 0 }));
  return STEPS_OUT.flatMap(out =>
    AROUND.map(([right, down], order) => ({
      aside: { x: right * (width / 2 + gap + out * height), y: down * (height / 2 + gap + out * height) },
      cost: order * 0.1 + out * FARTHER,
    }))
  );
};

// why: at the left and the right edge the next free place is above or below, and at the other two it is beside.
const alongEdge = ({ anchor, size }: Pin, frame: Frame): Choice[] => {
  const { x, y } = startOf({ anchor, size }, frame);
  const room = roomFor(frame, size);
  const isAtSide = room.x - Math.abs(x) < room.y - Math.abs(y);
  const [wide, high] = [size.width + GAP, size.height + GAP];
  return STEPS_IN.flatMap(inward =>
    ALONG_EDGE.map(along => ({
      aside: isAtSide
        ? { x: -Math.sign(x) * inward * wide, y: along * high }
        : { x: along * wide, y: -Math.sign(y) * inward * high },
      cost: (Math.abs(along) + 2 * inward) * FARTHER,
    }))
  );
};

const countryOf = ({ anchor: { at, reach }, holds }: Pin) => {
  const side = holds === "missed" ? Math.max(LEAST_COUNTRY, reach) : Math.max(2 * WIDEST_HALO, 1.4 * reach);
  return { box: { ...at, width: side, height: side }, weight: holds === "missed" ? HIDES_COUNTRY : HIDES_ANSWER };
};

interface Around {
  pins: Box[];
  countries: ReturnType<typeof countryOf>[];
}

const costOf = (box: Box, { pins, countries }: Around) => {
  const area = areaOf(box);
  const hidden = pins.reduce((sum, other) => sum + overlap(box, other) / Math.min(area, areaOf(other)), 0);
  const covered = countries.reduce(
    (sum, country) => sum + (overlap(box, country.box) / areaOf(country.box)) * country.weight,
    0
  );
  return hidden * HIDES_PIN + covered;
};

interface Seat {
  aside: Spot;
  box: Box;
  cost: number;
}

const bestOf = (pin: Pin, choices: Choice[], around: Around, frame: Frame) => {
  const start = startOf(pin, frame);
  const seats = choices.map(({ aside, cost }): Seat => {
    const { x, y } = standsAt(pin, aside, frame);
    const box = { x, y, width: pin.size.width, height: pin.size.height };
    const pushed = Math.hypot(x - start.x - aside.x, y - start.y - aside.y) / pin.size.height;
    return { aside, box, cost: cost + pushed * PUSHED + costOf(box, around) };
  });
  return seats.reduce((a, b) => (b.cost < a.cost ? b : a));
};

const settle = (pins: readonly Pin[], frame: Frame, first: Choice | null) => {
  const seats = new Map<Pin, Seat>();
  const seat = (pin: Pin) => {
    const others = pins.filter(other => other !== pin);
    const choices = pin.anchor.isFar ? alongEdge(pin, frame) : besideCountry(pin);
    // why: at the edge a name may land on the very country that it stands for.
    const countries = (pin.holds === "answer" ? pins : others).map(countryOf);
    const around = { pins: others.flatMap(other => seats.get(other)?.box ?? []), countries };
    seats.set(pin, bestOf(pin, pin.holds === "answer" && first !== null ? [first] : choices, around, frame));
  };
  // why: the first ones chose without knowing the last, so everyone chooses again.
  for (let round = 0; round < ROUNDS; round++) for (const pin of pins) seat(pin);
  return seats;
};

const COVERED = 0.03;

const boxAt = (pin: Pin, aside: Spot, frame: Frame): Box => ({ ...standsAt(pin, aside, frame), ...pin.size });

const isCovering = (one: Box, other: Box) => overlap(one, other) > COVERED * Math.min(areaOf(one), areaOf(other));

// why: half of a name tells nothing, so whoever finds no room to themselves is better off without theirs.
export const crowdedIn = (pins: readonly Pin[], asides: readonly Spot[], frame: Frame): number[] => {
  const boxes = pins.map((pin, place) => boxAt(pin, asides[place] ?? { x: 0, y: 0 }, frame));
  return boxes.flatMap((box, place) => {
    const isAlone = !boxes.some((other, theirs) => theirs !== place && isCovering(box, other));
    return isAlone || pins[place]?.holds !== "missed" ? [] : [place];
  });
};

// what: chooses a place for each pin, where they hide the least of each other and of the answer.
export const layOut = (pins: readonly Pin[], frame: Frame): Spot[] => {
  const name = pins.find(({ holds }) => holds === "answer");
  const tries = name === undefined ? [null] : besideCountry(name);
  const all = tries.map(first => settle(pins, frame, first));
  const total = (seats: Map<Pin, Seat>) => [...seats.values()].reduce((sum, { cost }) => sum + cost, 0);
  const best = all.reduce((a, b) => (total(b) < total(a) ? b : a));
  return pins.map(pin => best.get(pin)?.aside ?? { x: 0, y: 0 });
};
