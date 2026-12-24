import { flightTo } from "#web/globe/flight.ts";
import { momentOf, type Motion } from "#web/globe/motion.ts";
import { cameraForAnswer } from "#web/globe/overview.ts";
import { Painter, type Marks } from "#web/globe/painter.ts";
import { PinBoard } from "#web/globe/pin-board.ts";
import { closer, placeUnder, pulledBy, within, type Camera, type Frame, type Spot } from "#web/globe/sphere.ts";
import type { World } from "#web/globe/world.ts";

export const START: Camera = { lon: 35, lat: 24, zoom: 1.25 };

const MOST_DENSITY = 2;
const SPIN_GAP_MS = 30;
const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface Goal {
  country: string;
  // what: where others pressed, whose pins have to stay in the picture.
  others: readonly string[];
}

export interface Scene {
  marks: Marks;
  goal: Goal | null;
}

interface GlobeParts {
  canvas: HTMLCanvasElement;
  // what: holds the canvas and whatever stands on the globe.
  board: HTMLElement;
}

// why: it moves with every picture that the screen draws, and that would be far too much work for React.
export class LiveGlobe {
  private readonly canvas: HTMLCanvasElement;
  private readonly world: World;
  private readonly painter: Painter;
  private readonly pins: PinBoard;
  private readonly room: ResizeObserver;
  private frame: Frame = { width: 0, height: 0 };
  private camera = START;
  private motion: { does: Motion; since: number } | null = null;
  private marks: Marks = {};
  private goal = "";
  private answer: Camera | null = null;
  private beat = 0;
  private lastBeat = 0;

  constructor({ canvas, board }: GlobeParts, world: World) {
    this.canvas = canvas;
    this.world = world;
    this.painter = new Painter(world);
    this.pins = new PinBoard(board, world);
    this.measure();
    this.room = new ResizeObserver(() => {
      this.measure();
      // why: a canvas that changes its size is empty until it is painted, and that would show as a blink.
      this.paint();
    });
    this.room.observe(canvas);
  }

  get sight() {
    return { camera: this.camera, frame: this.frame };
  }

  show({ marks, goal }: Scene) {
    this.marks = marks;
    const key = goal === null ? "" : [goal.country, ...goal.others].join(" ");
    // why: the page tells the same answer again with everything that happens at the table, and one flight is enough.
    if (goal !== null && key !== this.goal) this.flyToAnswer(goal);
    if (goal !== null && this.answer !== null) this.pins.arrange(goal, { camera: this.answer, frame: this.frame });
    this.goal = key;
    this.wake();
  }

  hold() {
    this.motion = null;
  }

  pull(by: Spot) {
    this.goTo(pulledBy(this.camera, by, this.frame));
  }

  zoom(times: number, around: Spot) {
    const camera = closer(this.camera, times);
    const grown = camera.zoom / this.camera.zoom - 1;
    const isOnGlobe = placeUnder(around, this.camera, this.frame) !== null;
    const by = { x: (this.frame.width / 2 - around.x) * grown, y: (this.frame.height / 2 - around.y) * grown };
    // why: what lies under the fingers has to stay there while it grows.
    this.goTo(isOnGlobe ? pulledBy(camera, by, this.frame) : camera);
  }

  step(times: number) {
    const { does } = this.motion ?? {};
    // why: whoever presses twice wants to come twice as close, and the first step may still be on its way.
    this.fly(closer(does?.kind === "flight" ? does.flight.to : this.camera, times));
  }

  roll(speed: Spot) {
    if (!isCalm()) this.start({ kind: "roll", from: this.camera, speed });
  }

  spin() {
    if (!isCalm()) this.start({ kind: "spin", from: this.camera });
  }

  fly(to: Camera) {
    if (isCalm()) this.goTo(within(to));
    else this.start({ kind: "flight", flight: flightTo(this.camera, within(to)) });
  }

  close() {
    cancelAnimationFrame(this.beat);
    this.room.disconnect();
  }

  private flyToAnswer({ country, others }: Goal) {
    const land = this.world.lands.find(({ id }) => id === country);
    const places = this.world.lands.filter(({ id }) => others.includes(id)).map(({ place }) => place);
    // why: the card with the result has just taken some of the room, and the way there depends on what is left.
    this.measure();
    if (land === undefined) return;
    this.answer = cameraForAnswer(land, places, this.frame);
    this.fly(this.answer);
  }

  private measure() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === this.frame.width && height === this.frame.height) return;
    const density = Math.min(MOST_DENSITY, window.devicePixelRatio);
    this.canvas.width = Math.round(width * density);
    this.canvas.height = Math.round(height * density);
    this.frame = { width, height };
    this.canvas.getContext("2d")?.setTransform(density, 0, 0, density, 0, 0);
  }

  private goTo(camera: Camera) {
    this.motion = null;
    this.camera = camera;
    this.wake();
  }

  private start(does: Motion) {
    this.motion = { does, since: performance.now() };
    this.wake();
  }

  private wake() {
    if (this.beat === 0) this.beat = requestAnimationFrame(this.next);
  }

  private readonly next = (now: number) => {
    this.beat = 0;
    // why: a television may be old, and a globe that turns by itself looks as calm with half as many pictures.
    if (this.motion?.does.kind === "spin" && now - this.lastBeat < SPIN_GAP_MS) {
      this.wake();
      return;
    }
    this.lastBeat = now;
    if (this.motion !== null) {
      const { does, since } = this.motion;
      const { camera, isOver } = momentOf(does, Math.max(0, now - since), this.frame);
      this.camera = camera;
      if (isOver) this.motion = null;
      else this.wake();
    }
    this.paint();
  };

  private paint() {
    const pen = this.canvas.getContext("2d");
    if (pen === null || this.frame.width === 0) return;
    this.painter.paint(pen, this.sight, this.marks);
    this.pins.move(this.sight);
  }
}
