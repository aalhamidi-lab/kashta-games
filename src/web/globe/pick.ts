import { SMALL } from "#web/globe/halo.ts";
import { placeUnder, radiusIn, spotOf, type Camera, type Frame, type Place, type Spot } from "#web/globe/sphere.ts";
import { lineOf, type Land, type Line, type World } from "#web/globe/world.ts";

const GRIP_AT_SEA = 24;
const GRIP_ON_COAST = 16;

// why: a dot inside of another country would swallow its middle, so it draws a finger only as far as it can be seen.
const gripOnLand = (size: number) => Math.min(8, 3 * size + 2);

export interface Sight {
  camera: Camera;
  frame: Frame;
}

const crossings = ({ places }: Line, { lon, lat }: Place) => {
  let count = 0;
  for (let at = 2; at < places.length; at += 2) {
    const [x, y] = [places[at] ?? 0, places[at + 1] ?? 0];
    const [fromX, fromY] = [places[at - 2] ?? 0, places[at - 1] ?? 0];
    if (y > lat !== fromY > lat && lon < fromX + ((lat - fromY) / (y - fromY)) * (x - fromX)) count += 1;
  }
  return count;
};

const linesOf = ({ lines }: World, { rings }: Land) => rings.flat().flatMap(arc => lines[lineOf(arc)] ?? []);

export const landUnder = (world: World, place: Place) =>
  world.lands.find(land => {
    const count = linesOf(world, land).reduce((sum, line) => sum + crossings(line, place), 0);
    return land.isCountry && count % 2 === 1;
  }) ?? null;

interface Found {
  id: string;
  away: number;
}

const nearest = (found: Found[]) =>
  found.reduce<Found | null>((a, b) => (a !== null && a.away <= b.away ? a : b), null);

const awayFrom = ({ x, y }: Spot, other: Spot) => Math.hypot(x - other.x, y - other.y);

const awayFromMiddle = ({ id, middle }: Land, spot: Spot, { camera, frame }: Sight): Found => {
  const seen = spotOf(middle, camera, frame);
  return { id, away: seen.isFront ? awayFrom(spot, seen) : Infinity };
};

// why: some countries are too small on the screen to be hit, so there it counts how close to them the finger came.
const smallOnes = ({ lands }: World, spot: Spot, { camera, frame }: Sight, isAtSea: boolean) => {
  const radius = radiusIn(frame, camera.zoom);
  return lands
    .filter(({ isCountry, reach }) => isCountry && reach * radius < SMALL)
    .map(land => ({ found: awayFromMiddle(land, spot, { camera, frame }), size: land.reach * radius }))
    .filter(({ found, size }) => found.away <= (isAtSea ? GRIP_AT_SEA : gripOnLand(size)))
    .map(({ found }) => found);
};

const awayFromStretch = (spot: Spot, from: Spot, to: Spot) => {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const share = ((spot.x - from.x) * x + (spot.y - from.y) * y) / (x * x + y * y || 1);
  const along = Math.min(1, Math.max(0, share));
  return awayFrom(spot, { x: from.x + along * x, y: from.y + along * y });
};

const awayFromLine = ({ vectors }: Line, spot: Spot, { camera, frame }: Sight) => {
  let least = Infinity;
  let from: ReturnType<typeof spotOf> | null = null;
  for (let at = 0; at < vectors.length; at += 3) {
    const to = spotOf([vectors[at] ?? 0, vectors[at + 1] ?? 0, vectors[at + 2] ?? 0], camera, frame);
    if (from !== null && from.isFront && to.isFront) least = Math.min(least, awayFromStretch(spot, from, to));
    from = to;
  }
  return least;
};

const coasts = (world: World, spot: Spot, sight: Sight) =>
  world.lands
    .filter(({ isCountry }) => isCountry)
    .map((land): Found => {
      const shores = linesOf(world, land).filter(({ isCoast }) => isCoast);
      return { id: land.id, away: Math.min(...shores.map(shore => awayFromLine(shore, spot, sight))) };
    });

// what: the country that a finger means. A tiny one draws the finger to itself, and from the sea so does the coast.
export const pickAt = (world: World, spot: Spot, sight: Sight) => {
  const place = placeUnder(spot, sight.camera, sight.frame);
  if (place === null) return null;

  const under = landUnder(world, place);
  const small = smallOnes(world, spot, sight, under === null);
  // why: whoever aims at the middle of a country means that one, and not the smaller one beside it.
  const meant = nearest(under === null ? small : [awayFromMiddle(under, spot, sight), ...small]);
  if (meant !== null) return meant.id;

  const shore = nearest(coasts(world, spot, sight));
  return shore !== null && shore.away <= GRIP_ON_COAST ? shore.id : null;
};
