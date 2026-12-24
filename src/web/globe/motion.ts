import { cameraAt, type Flight } from "#web/globe/flight.ts";
import { pulledBy, within, type Camera, type Frame, type Spot } from "#web/globe/sphere.ts";

const FRICTION_MS = 260;
const SLOWEST = 0.02;
const DEGREES_PER_MS = 0.006;

// what: what the globe does by itself: it flies somewhere, rolls on after a finger let go, or turns like the earth.
export type Motion =
  | { kind: "flight"; flight: Flight }
  | { kind: "roll"; from: Camera; speed: Spot }
  | { kind: "spin"; from: Camera };

export interface Moment {
  camera: Camera;
  isOver: boolean;
}

const rolled = (from: Camera, speed: Spot, elapsed: number, frame: Frame): Moment => {
  const left = Math.exp(-elapsed / FRICTION_MS);
  const way = FRICTION_MS * (1 - left);
  return {
    camera: pulledBy(from, { x: speed.x * way, y: speed.y * way }, frame),
    isOver: Math.hypot(speed.x, speed.y) * left < SLOWEST,
  };
};

export const momentOf = (motion: Motion, elapsed: number, frame: Frame): Moment => {
  switch (motion.kind) {
    case "flight": {
      const { flight } = motion;
      return { camera: within(cameraAt(flight, elapsed)), isOver: elapsed >= flight.lasts };
    }
    case "roll":
      return rolled(motion.from, motion.speed, elapsed, frame);
    case "spin":
      return { camera: within({ ...motion.from, lon: motion.from.lon - elapsed * DEGREES_PER_MS }), isOver: false };
  }
};
