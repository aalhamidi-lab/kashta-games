import { angleBetween, radiusIn, type Camera, type Frame, type Place } from "#web/globe/sphere.ts";
import type { Land } from "#web/globe/world.ts";

const EASILY_HIT = 10;
const CLOSE_UP = 16;
const CLOSEST = 9;
const AGAIN = 2.2;

const LEAST_MS = 420;
const MOST_MS = 1300;
const MS_PER_ANGLE = 620;
const WIDE = 1.7;

// why: a country that is large enough already does not move, or the globe would jump at every tap.
export const cameraForPick = ({ place, reach }: Land, { zoom }: Camera, frame: Frame): Camera | null => {
  if (reach * radiusIn(frame, zoom) >= EASILY_HIT) return null;
  return { ...place, zoom: Math.max(zoom, Math.min(CLOSEST, CLOSE_UP / (reach * radiusIn(frame, 1)))) };
};

// why: whoever presses the same country again is after a smaller one beside it, so that spot comes closer.
export const cameraForAgain = (place: Place, { zoom }: Camera): Camera => ({ ...place, zoom: zoom * AGAIN });

export interface Flight {
  from: Camera;
  to: Camera;
  lasts: number;
}

export const flightTo = (from: Camera, to: Camera): Flight => {
  const way = angleBetween(from, to) + Math.abs(Math.log(to.zoom / from.zoom)) / 2;
  return { from, to, lasts: Math.min(MOST_MS, LEAST_MS + way * MS_PER_ANGLE) };
};

const eased = (share: number) => (share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2);

const shortWay = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180;

// what: where the camera is after this long. On a long way it steps back first, so that nobody loses the thread.
export const cameraAt = ({ from, to, lasts }: Flight, elapsed: number): Camera => {
  const share = eased(Math.min(1, Math.max(0, elapsed / lasts)));
  const straight = Math.log(from.zoom) + share * Math.log(to.zoom / from.zoom);
  const wide = Math.log(Math.max(1, WIDE / Math.max(0.01, angleBetween(from, to))));
  const back = Math.max(0, (Math.log(from.zoom) + Math.log(to.zoom)) / 2 - wide) * Math.sin(Math.PI * share);
  return {
    lon: from.lon + share * shortWay(from.lon, to.lon),
    lat: from.lat + share * (to.lat - from.lat),
    zoom: Math.exp(straight - back),
  };
};
