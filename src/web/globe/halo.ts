import { radiusIn, type Camera, type Frame } from "#web/globe/sphere.ts";
import type { Land } from "#web/globe/world.ts";

// why: below this a finger covers a country on the screen, and an eye passes over it.
export const SMALL = 7;
const DOT = 3;

export interface Sight {
  camera: Camera;
  frame: Frame;
}

export const sizeOf = ({ reach }: Land, { camera, frame }: Sight) => reach * radiusIn(frame, camera.zoom);

// why: an island state is thinner than its own outline, and nobody would know that there is something to press.
export const dotOf = (land: Land, sight: Sight) => {
  const dot = Math.min(2, Math.sqrt(sight.camera.zoom)) * DOT;
  return land.isTiny && sizeOf(land, sight) < dot ? dot : 0;
};

const ROOM = 8;
const EDGE = 3;

// what: how far from its middle the ring around a small country stands, so that its shape still shows inside of it.
export const haloAround = (size: number) => (size < SMALL ? size + ROOM : 0);

// what: how far out the widest of these rings reaches, for whatever has to stand beside it.
export const WIDEST_HALO = SMALL + ROOM + EDGE;
