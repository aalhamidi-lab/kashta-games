import { readFileSync, writeFileSync } from "node:fs";

import * as v from "valibot";

import { areaOf, bare, vectorsOf } from "./geometry.ts";
import { readMap, type Shape } from "./map.ts";
import { closeTo, tintsFor } from "./near.ts";

// what: draws the globe again: `node scripts/world/draw.ts MAP.geojson && npm run fix`, with the file SOURCE leads to.
const SOURCE =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_sau.geojson";
const WORLD = "src/web/globe/world.json";
const COUNTRIES = "src/content/countries.json";

const LEAST_ISLAND_KM2 = 400;
const TINTS = 6;
const UNPLAYED = "AQ";

const CountriesSchema = v.array(v.object({ id: v.string(), name: v.string(), capital: v.string() }));

const [, , path] = process.argv;
if (path === undefined) throw new Error(`Give me the map. It comes from ${SOURCE}`);

const map = readMap(path);
const vectors = vectorsOf(map);

// what: a country without its rocks in the ocean, and its largest part first. It never loses its last island.
const withoutSpecks = ({ id, rings }: Shape): Shape => {
  const sized = rings.map(ring => ({ ring, area: areaOf(ring, vectors) }));
  const least = Math.min(LEAST_ISLAND_KM2, Math.max(...sized.map(({ area }) => area)));
  const kept = sized.filter(({ area }) => area >= least).toSorted((a, b) => b.area - a.area);
  return { id, rings: kept.map(({ ring }) => ring) };
};

const shapes = map.shapes.map(withoutSpecks).toSorted((a, b) => a.id.localeCompare(b.id));
const played = shapes.filter(({ id }) => id !== UNPLAYED);
const countries = v.parse(CountriesSchema, JSON.parse(readFileSync(COUNTRIES, "utf8")));
const unnamed = played.filter(({ id }) => countries.every(country => country.id !== id)).map(({ id }) => id);
const undrawn = countries.filter(({ id }) => played.every(shape => shape.id !== id)).map(({ id }) => id);
if (unnamed.length + undrawn.length > 0)
  throw new Error(`no name for ${unnamed.join()}, no shape for ${undrawn.join()}`);

const close = closeTo(map, played);
const tints = tintsFor(played, close, TINTS);
const drawn = [...new Set(shapes.flatMap(({ rings }) => rings.flat().map(bare)))];
const places = new Map(drawn.map((arc, place) => [arc, place]));
const placeOf = (arc: number) => (arc < 0 ? ~(places.get(~arc) ?? 0) : (places.get(arc) ?? 0));
const round = (value: number, digits: number) => Number(value.toFixed(digits));
const world = {
  scale: map.scale.map(value => round(value, 9)),
  start: map.start.map(value => round(value, 6)),
  arcs: drawn.map(arc => (map.arcs[arc] ?? []).flat()),
  shapes: shapes.map(({ id, rings }) => ({
    id,
    tint: tints.get(id) ?? 0,
    middle: (map.middles.get(id) ?? [0, 0]).map(value => round(value, 2)),
    rings: rings.map(ring => ring.map(placeOf)),
  })),
};
const listed = countries.map(({ id, name, capital }) => ({
  id,
  name,
  capital,
  near: [...(close.get(id) ?? [])].toSorted(),
}));
writeFileSync(WORLD, `${JSON.stringify(world)}\n`);
writeFileSync(COUNTRIES, `${JSON.stringify(listed)}\n`);
