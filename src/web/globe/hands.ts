import type { Spot } from "#web/globe/sphere.ts";

const SLOP = 7;
const RECENT_MS = 90;
const STEP = 46;
const CLOSER = 1.5;
const PER_NOTCH = 0.0016;

export interface Hands {
  hold: () => void;
  pull: (by: Spot) => void;
  zoom: (times: number, around: Spot) => void;
  letGo: (speed: Spot) => void;
  press: (spot: Spot) => void;
}

interface Step extends Spot {
  at: number;
}

const STILL: Spot = { x: 0, y: 0 };
const KEYS: Record<string, Spot> = {
  ArrowLeft: { x: STEP, y: 0 },
  ArrowRight: { x: -STEP, y: 0 },
  ArrowUp: { x: 0, y: STEP },
  ArrowDown: { x: 0, y: -STEP },
};
const ZOOM_KEYS: Record<string, number> = { "+": CLOSER, "=": CLOSER, "-": 1 / CLOSER };

const apart = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);
const between = (one: Spot, other: Spot) => ({ x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 });

const speedOf = (steps: Step[], now: number): Spot => {
  const recent = steps.filter(({ at }) => now - at < RECENT_MS);
  const [first] = recent;
  const last = recent.at(-1);
  if (first === undefined || last === undefined || last.at === first.at) return STILL;
  const lasted = last.at - first.at;
  return { x: (last.x - first.x) / lasted, y: (last.y - first.y) / lasted };
};

// what: tells a finger that turns the globe from two that bring it closer, and from one that only presses.
export class Grip {
  private readonly canvas: HTMLCanvasElement;
  private readonly hands: Hands;
  private readonly fingers = new Map<number, Spot>();
  private start: Spot = STILL;
  private isPress = false;
  private steps: Step[] = [];

  constructor(canvas: HTMLCanvasElement, hands: Hands) {
    this.canvas = canvas;
    this.hands = hands;
  }

  readonly down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const spot = this.spotOf(event);
    this.canvas.setPointerCapture(event.pointerId);
    this.fingers.set(event.pointerId, spot);
    this.isPress = this.fingers.size === 1;
    this.start = spot;
    this.steps = [];
    this.hands.hold();
  };

  readonly move = (event: PointerEvent) => {
    const was = this.fingers.get(event.pointerId);
    if (was === undefined) return;
    const spot = this.spotOf(event);
    if (this.isPress && apart(spot, this.start) < SLOP) return;

    this.isPress = false;
    this.fingers.set(event.pointerId, spot);
    const other = [...this.fingers].find(([id]) => id !== event.pointerId)?.[1];
    if (other === undefined) this.turn(was, spot, event.timeStamp);
    else this.pinch(was, spot, other);
  };

  readonly up = (event: PointerEvent) => {
    if (!this.fingers.delete(event.pointerId)) return;
    if (this.fingers.size > 0) {
      this.steps = [];
      return;
    }
    if (this.isPress) this.hands.press(this.start);
    else this.hands.letGo(speedOf(this.steps, event.timeStamp));
  };

  readonly cancel = ({ pointerId }: PointerEvent) => {
    this.fingers.delete(pointerId);
    this.isPress = false;
  };

  readonly wheel = (event: WheelEvent) => {
    event.preventDefault();
    this.hands.zoom(Math.exp(-event.deltaY * PER_NOTCH), this.spotOf(event));
  };

  readonly key = (event: KeyboardEvent) => {
    const by = KEYS[event.key];
    const times = ZOOM_KEYS[event.key];
    const middle = { x: this.canvas.clientWidth / 2, y: this.canvas.clientHeight / 2 };
    if (by !== undefined) this.hands.pull(by);
    else if (times !== undefined) this.hands.zoom(times, middle);
    else if (event.key === "Enter" || event.key === " ") this.hands.press(middle);
    else return;
    event.preventDefault();
  };

  private turn(was: Spot, spot: Spot, at: number) {
    this.steps = [...this.steps.filter(step => at - step.at < RECENT_MS), { ...spot, at }];
    this.hands.pull({ x: spot.x - was.x, y: spot.y - was.y });
  }

  private pinch(was: Spot, spot: Spot, other: Spot) {
    const [before, after] = [between(was, other), between(spot, other)];
    this.hands.zoom(apart(spot, other) / Math.max(1, apart(was, other)), after);
    this.hands.pull({ x: after.x - before.x, y: after.y - before.y });
  }

  private spotOf({ clientX, clientY }: MouseEvent): Spot {
    const { left, top } = this.canvas.getBoundingClientRect();
    return { x: clientX - left, y: clientY - top };
  }
}

export const watchHands = (canvas: HTMLCanvasElement, hands: Hands) => {
  const grip = new Grip(canvas, hands);
  const watch = new AbortController();
  const { signal } = watch;
  canvas.addEventListener("pointerdown", grip.down, { signal });
  canvas.addEventListener("pointermove", grip.move, { signal });
  canvas.addEventListener("pointerup", grip.up, { signal });
  canvas.addEventListener("pointercancel", grip.cancel, { signal });
  canvas.addEventListener("wheel", grip.wheel, { signal, passive: false });
  canvas.addEventListener("keydown", grip.key, { signal });
  return () => watch.abort();
};
