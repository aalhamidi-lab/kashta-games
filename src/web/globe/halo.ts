// why: below this a finger covers a country on the screen, and an eye passes over it.
export const SMALL = 7;

const ROOM = 8;
const EDGE = 3;

// what: how far from its middle the ring around a small country stands, so that its shape still shows inside of it.
export const haloAround = (size: number) => (size < SMALL ? size + ROOM : 0);

// what: how far out the widest of these rings reaches, for whatever has to stand beside it.
export const WIDEST_HALO = SMALL + ROOM + EDGE;
