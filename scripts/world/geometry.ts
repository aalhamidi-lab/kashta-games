import type { WorldMap } from "./map.ts";

const EARTH_KM = 6371;
const RAD = Math.PI / 180;

// what: a place on the globe as an arrow from its middle, so that distances need no angles.
export type Vector = readonly [number, number, number];

export const bare = (arc: number) => (arc < 0 ? ~arc : arc);

export const vectorsOf = ({ arcs, scale, start }: WorldMap): Vector[][] =>
  arcs.map(arc => {
    let [x, y] = [0, 0];
    return arc.map(([dx, dy]): Vector => {
      x += dx;
      y += dy;
      const [lon, lat] = [(x * scale[0] + start[0]) * RAD, (y * scale[1] + start[1]) * RAD];
      return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    });
  });

export const lineOf = (ring: readonly number[], vectors: Vector[][]) =>
  ring.flatMap(arc => (arc < 0 ? (vectors[~arc] ?? []).toReversed() : (vectors[arc] ?? [])));

// what: the square kilometres inside a ring.
export const areaOf = (ring: readonly number[], vectors: Vector[][]) => {
  const line = lineOf(ring, vectors);
  const sum = line.reduce((total, [x, y, z], at) => {
    const [u, v, w] = line[(at + 1) % line.length] ?? [x, y, z];
    const turn = Math.atan2(x * v - y * u, x * u + y * v);
    return total + turn * (2 + z + w);
  }, 0);
  return (Math.abs(sum) * EARTH_KM ** 2) / 2;
};

export const kilometres = (from: Vector[], to: Vector[]) => {
  let most = -1;
  for (const [x, y, z] of from) for (const [u, v, w] of to) most = Math.max(most, x * u + y * v + z * w);
  return EARTH_KM * Math.acos(Math.min(1, most));
};
