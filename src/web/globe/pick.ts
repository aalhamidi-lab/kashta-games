import { dotOf, SMALL, sizeOf, type Sight } from "#web/globe/halo.ts";
import { placeUnder, radiusIn, spotOf, type Place, type Spot } from "#web/globe/sphere.ts";
import { lineOf, type Land, type Line, type World } from "#web/globe/world.ts";

const GRIP_AT_SEA = 24;
const GRIP_ON_COAST = 16;
const GRIP_ON_LAND = 4;
const GRIP_ON_DOT = 2;
const SLIP = 3;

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

const awayFromEdge = (lines: readonly Line[], spot: Spot, sight: Sight) =>
  Math.min(...lines.map(line => awayFromLine(line, spot, sight)));

const awayFromMiddle = ({ middle }: Land, spot: Spot, { camera, frame }: Sight) => {
  const seen = spotOf(middle, camera, frame);
  return seen.isFront ? awayFrom(spot, seen) : Infinity;
};

const depthOf = ({ depth }: Land, { camera, frame }: Sight) => depth * radiusIn(frame, camera.zoom);

const isSmall = (land: Land, sight: Sight) => land.isCountry && sizeOf(land, sight) < SMALL;

const gripOnLand = (land: Land, sight: Sight) =>
  Math.max(sizeOf(land, sight), dotOf(land, sight)) + (land.isTiny ? GRIP_ON_DOT : GRIP_ON_LAND);

// what: the small ones that the finger touches while it is on another country.
const touched = ({ lands }: World, spot: Spot, sight: Sight) =>
  lands
    .filter(land => isSmall(land, sight) && awayFromMiddle(land, spot, sight) <= gripOnLand(land, sight))
    .map(land => ({ id: land.id, away: awayFromMiddle(land, spot, sight) }));

// why: from afar a finger covers all of Italy with San Marino in it, and whoever presses there means Italy.
const pickOnLand = (world: World, under: Land, spot: Spot, sight: Sight) => {
  const small = nearest(touched(world, spot, sight));
  if (small === null) return under.id;
  const awayFromHeart = depthOf(under, sight) - awayFromEdge(linesOf(world, under), spot, sight);
  return small.away + SLIP < awayFromHeart ? small.id : under.id;
};

const pickAtSea = (world: World, spot: Spot, sight: Sight) => {
  const found = world.lands
    .filter(({ isCountry }) => isCountry)
    .flatMap((land): Found[] => {
      const coast = linesOf(world, land).filter(({ isCoast }) => isCoast);
      const shore = awayFromEdge(coast, spot, sight);
      const isIsland = isSmall(land, sight);
      const away = isIsland ? Math.min(shore, awayFromMiddle(land, spot, sight)) : shore;
      if (away > (isIsland ? GRIP_AT_SEA : GRIP_ON_COAST)) return [];
      // why: people press the heart of a country, so a wide one is missed by more than the water between.
      return [{ id: land.id, away: away + depthOf(land, sight) }];
    });
  return nearest(found)?.id ?? null;
};

// what: the country that a finger means: the one it is on, or from the sea the one it most likely slipped off.
export const pickAt = (world: World, spot: Spot, sight: Sight) => {
  const place = placeUnder(spot, sight.camera, sight.frame);
  if (place === null) return null;
  const under = landUnder(world, place);
  return under === null ? pickAtSea(world, spot, sight) : pickOnLand(world, under, spot, sight);
};
