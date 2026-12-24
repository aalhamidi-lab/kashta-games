import type { Sight } from "#web/globe/pick.ts";
import { axesOf, radiusIn } from "#web/globe/sphere.ts";

const LEAST_STEP = 0.7;

export interface Flat {
  spots: Float32Array;
  // what: how much of it is in use. The rest is left over from another picture.
  length: number;
  isSeen: boolean;
}

export const flatFor = (vectors: Float32Array): Flat => ({
  spots: new Float32Array((vectors.length / 3) * 2),
  length: 0,
  isSeen: false,
});

// why: from afar a coast has far more bends than the screen has dots, and drawing each of them takes a phone its time.
const thinOut = (flat: Flat) => {
  const { spots } = flat;
  let kept = 2;
  for (let at = 2; at < spots.length; at += 2) {
    const x = spots[at] ?? 0;
    const y = spots[at + 1] ?? 0;
    const step = Math.abs(x - (spots[kept - 2] ?? 0)) + Math.abs(y - (spots[kept - 1] ?? 0));
    // why: the last one stays in any case, because there the next line goes on.
    if (step < LEAST_STEP && at < spots.length - 2) continue;
    spots[kept] = x;
    spots[kept + 1] = y;
    kept += 2;
  }
  flat.length = kept;
};

export const turnedTo = ({ camera, frame }: Sight) => ({
  ...axesOf(camera),
  x: frame.width / 2,
  y: frame.height / 2,
  radius: radiusIn(frame, camera.zoom),
});

export type Turned = ReturnType<typeof turnedTo>;

// why: this runs for every point in every picture, so it makes nothing new. What lies behind is pushed out to the rim.
export const flatten = (vectors: Float32Array, { right, up, front, x, y, radius }: Turned, flat: Flat) => {
  flat.isSeen = false;
  for (let from = 0, to = 0; from < vectors.length; from += 3, to += 2) {
    const a = vectors[from] ?? 0;
    const b = vectors[from + 1] ?? 0;
    const c = vectors[from + 2] ?? 0;
    const across = a * right[0] + b * right[1] + c * right[2];
    const upwards = a * up[0] + b * up[1] + c * up[2];
    const isFront = a * front[0] + b * front[1] + c * front[2] > 0;
    const size = isFront ? radius : radius / (Math.hypot(across, upwards) || 1);
    if (isFront) flat.isSeen = true;
    flat.spots[to] = x + across * size;
    flat.spots[to + 1] = y - upwards * size;
  }
  thinOut(flat);
};
