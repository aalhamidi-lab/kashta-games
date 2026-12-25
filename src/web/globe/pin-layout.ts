import { WIDEST_HALO } from "#web/globe/halo.ts";
import type { Frame, Spot } from "#web/globe/sphere.ts";

export interface Pin {
  // what: where its country is, counted from the middle of the picture, and how far the country goes from there.
  at: Spot;
  reach: number;
  size: Frame;
  isAnswer: boolean;
}

interface Box extends Frame, Spot {}

const HIDES_PIN = 16;
const HIDES_COUNTRY = 2;
const HIDES_ANSWER = 12;
const MOVED = 6;
const LEAST_COUNTRY = 14;
const GAP = 3;
const ARROW = 0.24;
const RIM = 5;
const ROUNDS = 3;

const UP_OR_DOWN = [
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

const shared = (one: number, other: number, away: number) =>
  Math.max(0, Math.min(one, other, (one + other) / 2 - Math.abs(away)));

const overlap = (one: Box, other: Box) =>
  shared(one.width, other.width, one.x - other.x) * shared(one.height, other.height, one.y - other.y);

const kept = (value: number, room: number) => Math.min(Math.max(value, -Math.max(0, room)), Math.max(0, room));

export const keptIn = ({ width, height }: Frame, { x, y }: Spot, size: Frame): Spot => ({
  x: kept(x, (width - size.width) / 2 - RIM),
  y: kept(y, (height - size.height) / 2 - RIM),
});

const gapOf = ({ reach, size, isAnswer }: Pin) =>
  isAnswer ? Math.max(WIDEST_HALO, reach) + size.height * ARROW : reach * 0.5 + GAP;

interface Country extends Box {
  weight: number;
}

const countryOf = ({ at, reach, isAnswer }: Pin): Country => {
  const side = Math.max(LEAST_COUNTRY, reach);
  return { ...at, width: side, height: side, weight: isAnswer ? HIDES_ANSWER : HIDES_COUNTRY };
};

interface Around {
  pins: Box[];
  countries: Country[];
}

const costOf = (box: Box, moved: number, { pins, countries }: Around) =>
  pins.reduce((sum, other) => sum + overlap(box, other), 0) * HIDES_PIN +
  countries.reduce((sum, country) => sum + overlap(box, country) * country.weight, 0) +
  moved * MOVED;

const bestOf = (pin: Pin, around: Around, frame: Frame) => {
  const gap = gapOf(pin);
  const choices = (pin.isAnswer ? UP_OR_DOWN : AROUND).map(([right, down], order) => {
    const aside = { x: right * (pin.size.width / 2 + gap), y: down * (pin.size.height / 2 + gap) };
    const wanted = { x: pin.at.x + aside.x, y: pin.at.y + aside.y };
    const { x, y } = keptIn(frame, wanted, pin.size);
    const box = { x, y, width: pin.size.width, height: pin.size.height };
    const moved = Math.hypot(x - wanted.x, y - wanted.y);
    return { aside, box, cost: order + costOf(box, moved, around) };
  });
  return choices.reduce((a, b) => (b.cost < a.cost ? b : a));
};

// what: chooses a side of its country for each pin, where it hides the least of the pins and countries around it.
export const layOut = (pins: readonly Pin[], frame: Frame): Spot[] => {
  const chosen = new Map<Pin, ReturnType<typeof bestOf>>();
  // why: the first ones chose without knowing the last, so everyone chooses again.
  for (const pin of Array.from({ length: ROUNDS }, () => pins).flat()) {
    const others = pins.filter(other => other !== pin);
    const boxes = others.flatMap(other => chosen.get(other)?.box ?? []);
    // why: at the edge a name may land on the very country that it stands for.
    const countries = (pin.isAnswer ? pins : others).map(countryOf);
    chosen.set(pin, bestOf(pin, { pins: boxes, countries }, frame));
  }
  return pins.map(pin => chosen.get(pin)?.aside ?? { x: 0, y: 0 });
};
