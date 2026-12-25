import { isCountry } from "#content/countries.ts";
import { vectorAt, type Place, type Vector } from "#web/globe/sphere.ts";
import type { WorldFile } from "#web/globe/world-file.ts";

const RAD = Math.PI / 180;
const EDGE = 179.99;
const TINY = 0.005;

// what: a country. As angles: about how far its main part goes from its middle, and how far its heart is from its edge.
export interface Land {
  id: string;
  tint: number;
  isCountry: boolean;
  middle: Vector;
  place: Place;
  reach: number;
  depth: number;
  isTiny: boolean;
  rings: readonly (readonly number[])[];
}

export interface Line {
  places: Float32Array;
  vectors: Float32Array;
  isCoast: boolean;
  // why: the flat map that the drawing comes from is cut here, and nobody should see the cut.
  isCut: boolean;
}

export interface World {
  lines: readonly Line[];
  lands: readonly Land[];
}

export const lineOf = (arc: number) => (arc < 0 ? ~arc : arc);

const placesIn = (steps: readonly number[], { scale, start }: Pick<WorldFile, "scale" | "start">) => {
  const places = new Float32Array(steps.length);
  const [x = 0, y = 0] = start;
  const [across = 1, up = 1] = scale;
  let [lon, lat] = [0, 0];
  for (let at = 0; at < steps.length; at += 2) {
    lon += steps[at] ?? 0;
    lat += steps[at + 1] ?? 0;
    places[at] = lon * across + x;
    places[at + 1] = lat * up + y;
  }
  return places;
};

const vectorsOf = (places: Float32Array) => {
  const vectors = new Float32Array((places.length / 2) * 3);
  for (let at = 0; at < places.length; at += 2) {
    vectors.set(vectorAt({ lon: places[at] ?? 0, lat: places[at + 1] ?? 0 }), (at / 2) * 3);
  }
  return vectors;
};

const areaOf = (ring: readonly number[], lines: readonly Float32Array[]) => {
  let area = 0;
  for (const arc of ring) {
    const places = lines[lineOf(arc)] ?? new Float32Array();
    const way = arc < 0 ? -1 : 1;
    for (let at = 2; at < places.length; at += 2) {
      const turn = ((places[at] ?? 0) - (places[at - 2] ?? 0)) * RAD;
      const height = Math.sin((places[at + 1] ?? 0) * RAD) + Math.sin((places[at - 1] ?? 0) * RAD);
      area += (way * turn * height) / 2;
    }
  }
  return Math.abs(area);
};

const lengthOf = (ring: readonly number[], lines: readonly Float32Array[]) => {
  let length = 0;
  for (const arc of ring) {
    const vectors = lines[lineOf(arc)] ?? new Float32Array();
    for (let at = 3; at < vectors.length; at += 3) {
      const step = (axis: number) => (vectors[at + axis] ?? 0) - (vectors[at + axis - 3] ?? 0);
      length += Math.hypot(step(0), step(1), step(2));
    }
  }
  return length;
};

const isCut = (places: Float32Array) => places.every((value, at) => at % 2 === 1 || Math.abs(value) > EDGE);

// what: the drawing in the file, made ready to be turned around.
export const worldFrom = ({ scale, start, arcs, shapes }: WorldFile): World => {
  const lines = arcs.map(steps => placesIn(steps, { scale, start }));
  const vectors = lines.map(vectorsOf);
  const used = new Uint8Array(lines.length);
  for (const arc of shapes.flatMap(({ rings }) => rings.flat())) used[lineOf(arc)] = (used[lineOf(arc)] ?? 0) + 1;
  return {
    lines: lines.map((places, line) => ({
      places,
      vectors: vectors[line] ?? new Float32Array(),
      isCoast: used[line] === 1,
      isCut: isCut(places),
    })),
    lands: shapes.map(({ id, tint, middle: [lon = 0, lat = 0], rings }) => {
      const [main = []] = rings;
      const area = areaOf(main, lines);
      const reach = Math.sqrt(area / Math.PI);
      return {
        id,
        tint,
        isCountry: isCountry(id),
        middle: vectorAt({ lon, lat }),
        place: { lon, lat },
        reach,
        depth: (2 * area) / lengthOf(main, vectors),
        isTiny: reach < TINY,
        rings,
      };
    }),
  };
};
