import { areaOf, bare, kilometres, lineOf, vectorsOf, type Vector } from "./geometry.ts";
import type { Shape, WorldMap } from "./map.ts";

const STRAIT_KM = 80;
const TOUCHING_KM = 40;
const ISLAND_REACH_KM = 500;
const MOST_NEAR_ISLAND = 4;

const LARGE_PART = 0.2;
const CLOSE_PART_KM = 500;

// why: they share the island of Timor, and the main parts of Indonesia are far from it.
const ALSO_CLOSE = [["TL", "ID"]] as const;

type Links = ReadonlyMap<string, ReadonlySet<string>>;

// why: Guiana belongs to France, and still nobody who presses France is close to Brazil.
const mainParts = ({ rings }: Shape, vectors: Vector[][]) => {
  const parts = rings
    .map(ring => ({ ring, line: lineOf(ring, vectors), area: areaOf(ring, vectors) }))
    .toSorted((a, b) => b.area - a.area);
  const [largest] = parts;
  if (largest === undefined) return [];
  return parts
    .filter(({ line, area }) => area >= largest.area * LARGE_PART || kilometres(line, largest.line) <= CLOSE_PART_KM)
    .map(({ ring }) => ring);
};

interface Gap {
  id: string;
  km: number;
}

const reachOf = (gaps: Gap[]) => {
  const sorted = gaps.toSorted((a, b) => a.km - b.km);
  const isIsland = (sorted[0]?.km ?? 0) > TOUCHING_KM;
  if (!isIsland) return sorted.filter(({ km }) => km <= STRAIT_KM);
  const reached = sorted.filter(({ km }) => km <= ISLAND_REACH_KM).slice(0, MOST_NEAR_ISLAND);
  return reached.length > 0 ? reached : sorted.slice(0, 1);
};

const linked = (ids: string[], pairs: (readonly [string, string])[]): Links => {
  const links = new Map(ids.map(id => [id, new Set<string>()]));
  for (const [a, b] of pairs) {
    links.get(a)?.add(b);
    links.get(b)?.add(a);
  }
  return links;
};

const arcsIn = (rings: number[][]) => new Set(rings.flat().map(bare));

const hasBorder = (one: ReadonlySet<number>, other: ReadonlySet<number>) => [...one].some(arc => other.has(arc));

// what: who is close to whom: over a border, over a narrow strait, and for an island over a stretch of sea.
export const closeTo = (map: WorldMap, shapes: Shape[]) => {
  const vectors = vectorsOf(map);
  const parts = shapes.map(shape => {
    const arcs = arcsIn(mainParts(shape, vectors));
    return { id: shape.id, arcs, points: [...arcs].flatMap(arc => vectors[arc] ?? []) };
  });
  const pairs = parts.flatMap(({ id, arcs, points }) => {
    const gaps = parts
      .filter(other => other.id !== id)
      .map(other => ({ id: other.id, km: hasBorder(arcs, other.arcs) ? 0 : kilometres(points, other.points) }));
    return reachOf(gaps).map(other => [id, other.id] as const);
  });
  return linked(
    parts.map(({ id }) => id),
    [...pairs, ...ALSO_CLOSE]
  );
};

const touching = (shapes: Shape[]) => {
  const parts = shapes.map(({ id, rings }) => ({ id, arcs: arcsIn(rings) }));
  return parts.flatMap(({ id, arcs }) =>
    parts.filter(other => other.id !== id && hasBorder(arcs, other.arcs)).map(other => [id, other.id] as const)
  );
};

// what: a number for the colour of each country, so that no two beside each other share one, and each is used as often.
export const tintsFor = (shapes: Shape[], close: Links, tints: number) => {
  const pairs = [...close].flatMap(([id, others]) => [...others].map(other => [id, other] as const));
  const links = linked([...close.keys()], [...pairs, ...touching(shapes)]);
  const chosen = new Map<string, number>();
  const used = Array.from({ length: tints }, () => 0);
  const takenAround = (id: string) => new Set([...(links.get(id) ?? [])].flatMap(other => chosen.get(other) ?? []));
  const left = new Set(links.keys());
  while (left.size > 0) {
    // why: whoever has the fewest colours left to choose from goes first, or there would be none left for them.
    const [id = ""] = [...left].toSorted(
      (a, b) => takenAround(b).size - takenAround(a).size || (links.get(b)?.size ?? 0) - (links.get(a)?.size ?? 0)
    );
    const taken = takenAround(id);
    const free = used.map((count, tint) => ({ count, tint })).filter(({ tint }) => !taken.has(tint));
    const [best] = free.toSorted((a, b) => a.count - b.count);
    if (best === undefined) throw new Error(`${id} has a neighbour in every colour`);
    chosen.set(id, best.tint);
    used[best.tint] = best.count + 1;
    left.delete(id);
  }
  return chosen;
};
