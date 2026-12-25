import type { Sight } from "#web/globe/halo.ts";
import { radiusIn, spotOf, type Frame, type Spot } from "#web/globe/sphere.ts";
import type { Land } from "#web/globe/world.ts";

const MOST_REACH = 0.1;

// what: where a country is, counted from the middle of the picture, and how far it goes from there.
export interface Anchor {
  at: Spot;
  reach: number;
  // what: whether it is out of the picture. Then its pin waits at the edge, and an arrow points the way there.
  isFar: boolean;
}

const isInside = ({ x, y }: Spot, { width, height }: Frame) => Math.abs(x) < width / 2 && Math.abs(y) < height / 2;

export const anchorOf = ({ middle, reach }: Land, { camera, frame }: Sight): Anchor => {
  const radius = radiusIn(frame, camera.zoom);
  const { x, y, isFront } = spotOf(middle, camera, frame);
  const [across, down] = [x - frame.width / 2, y - frame.height / 2];
  // why: whoever pressed on the far side of the earth still has to be seen, so they wait at its rim.
  const out = isFront ? 1 : radius / (Math.hypot(across, down) || 1);
  const at = { x: across * out, y: down * out };
  const most = Math.min(frame.width, frame.height) * MOST_REACH;
  return { at, reach: Math.min(most, reach * radius), isFar: !isFront || !isInside(at, frame) };
};
