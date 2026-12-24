import {
  angleBetween,
  placeAt,
  pulledBy,
  radiusIn,
  spotOf,
  vectorAt,
  type Camera,
  type Frame,
  type Place,
  type Vector,
} from "#web/globe/sphere.ts";
import type { Land } from "#web/globe/world.ts";

const SHOWN = 0.11;
const SHOWN_FROM = 1.15;
const SHOWN_CLOSEST = 7;
const NEAR = 0.45;
const TOO_FAR = 1.05;
const STEPS = 24;
const ROOM_ASIDE = 0.2;
const ROOM_ABOVE = 0.3;
const ROOM_FOR_NAME = 0.055;

const distance = (one: Vector, other: Vector) => Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);

const between = (one: Vector, other: Vector, share: number): Vector => [
  one[0] + (other[0] - one[0]) * share,
  one[1] + (other[1] - one[1]) * share,
  one[2] + (other[2] - one[2]) * share,
];

// what: the middle of the smallest circle around all of them. Each step goes a shorter way to the farthest one.
const middleOf = (first: Vector, rest: readonly Vector[]) =>
  Array.from({ length: STEPS }, (_, step) => 1 / (step + 2)).reduce((middle, share) => {
    const farthest = rest.reduce((a, b) => (distance(b, middle) > distance(a, middle) ? b : a), first);
    return between(middle, farthest, share);
  }, first);

// why: one press far away would make everything small around the others, so the far ones wait at the edge.
const shownBeside = (answer: Place, others: readonly Place[]) => {
  const near = others.filter(other => angleBetween(answer, other) < NEAR);
  return near.length > 0 ? near : others.filter(other => angleBetween(answer, other) < TOO_FAR);
};

// what: comes as close to the answer as every other press allows, with room around them for faces and names.
export const cameraForAnswer = ({ place, reach }: Land, others: readonly Place[], frame: Frame): Camera => {
  const side = Math.min(frame.width, frame.height);
  const close = Math.min(SHOWN_CLOSEST, Math.max(SHOWN_FROM, (SHOWN * side) / (reach * radiusIn(frame, 1))));
  const shown = shownBeside(place, others).map(vectorAt);
  const middle = placeAt(middleOf(vectorAt(place), shown));
  const zooms = [vectorAt(place), ...shown].map(vector => {
    const { x, y } = spotOf(vector, { ...middle, zoom: 1 }, frame);
    const across = (frame.width / 2 - ROOM_ASIDE * side) / Math.abs(x - frame.width / 2);
    return Math.min(across, (frame.height / 2 - ROOM_ABOVE * side) / Math.abs(y - frame.height / 2));
  });
  const camera = { ...middle, zoom: Math.max(1, Math.min(close, ...zooms)) };
  const down = spotOf(vectorAt(place), camera, frame).y - frame.height / 2;
  // why: the name of the answer is higher than a face, so it gets a little more of the room at the edge.
  return pulledBy(camera, { x: 0, y: -Math.sign(down) * Math.min(Math.abs(down), ROOM_FOR_NAME * side) }, frame);
};
