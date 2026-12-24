import { flatFor, flatten, turnedTo, type Flat, type Turned } from "#web/globe/flat.ts";
import { graticule } from "#web/globe/graticule.ts";
import { circle, fill, follow, lightOn, startOf, stroke, type Pen } from "#web/globe/pen.ts";
import type { Sight } from "#web/globe/pick.ts";
import { spotOf } from "#web/globe/sphere.ts";
import { lineOf, type Land, type World } from "#web/globe/world.ts";

export type Tone = "lit" | "right" | "near" | "wrong";
export type Marks = Readonly<Record<string, Tone>>;

const INK = "#0e1b2c";
const SEA = "#58c1f2";
const AIR = "rgb(88 193 242 / 32%)";
const ICE = "#f6fafd";
const BORDER = "rgb(14 27 44 / 50%)";
const NET = "rgb(255 255 255 / 30%)";
const TINTS = ["#ffd1e0", "#ffe59a", "#d9efa0", "#ffcf9e", "#ddd0ff", "#bff0e0"];
const TONES: Record<Tone, string> = { lit: "#ffc414", right: "#0b7f53", near: "#ff8a1f", wrong: "#d92a25" };

const RIM = 3;
const AIR_DEPTH = 7;
const DOT = 3;
const HALO = 10;

const NOWHERE = flatFor(new Float32Array(3));

const tintOf = ({ isCountry, tint }: Land) => (isCountry ? TINTS[tint] : undefined) ?? ICE;

// what: draws the globe the way it looks from a camera, with some countries marked.
export class Painter {
  private readonly lines: World["lines"];
  private readonly lands: World["lands"];
  private readonly flats: Flat[];
  private readonly net = graticule().map(vectors => ({ vectors, flat: flatFor(vectors) }));

  constructor({ lines, lands }: World) {
    this.lines = lines;
    this.lands = lands;
    this.flats = lines.map(({ vectors }) => flatFor(vectors));
  }

  paint(pen: Pen, sight: Sight, marks: Marks) {
    const turned = turnedTo(sight);
    for (const [place, flat] of this.flats.entries()) {
      flatten(this.lines[place]?.vectors ?? new Float32Array(), turned, flat);
    }
    const seen = this.lands.filter(land => this.isSeen(land));

    pen.clearRect(0, 0, sight.frame.width, sight.frame.height);
    pen.lineJoin = "bevel";
    circle(pen, turned, turned.radius + AIR_DEPTH);
    fill(pen, AIR);
    circle(pen, turned, turned.radius);
    fill(pen, SEA);
    pen.save();
    pen.clip();
    this.drawNet(pen, turned);
    for (const land of seen) {
      this.trace(pen, land);
      fill(pen, tintOf(land));
    }
    this.drawLines(pen, false);
    stroke(pen, BORDER, 1);
    this.drawLines(pen, true);
    stroke(pen, INK, 1.4);
    circle(pen, turned, turned.radius);
    fill(pen, lightOn(pen, turned, turned.radius));
    for (const land of this.lands) if (land.isTiny) this.drawDot(pen, land, sight);
    for (const land of this.lands) this.mark(pen, land, sight, marks[land.id]);
    pen.restore();
    circle(pen, turned, turned.radius);
    stroke(pen, INK, RIM);
  }

  private isSeen({ rings }: Land) {
    return rings.some(ring => ring.some(arc => this.flats[lineOf(arc)]?.isSeen));
  }

  private trace(pen: Pen, { rings }: Land) {
    pen.beginPath();
    for (const ring of rings) {
      const { x, y } = startOf(this.flatOf(ring[0] ?? 0), (ring[0] ?? 0) < 0);
      pen.moveTo(x, y);
      for (const arc of ring) follow(pen, this.flatOf(arc), arc < 0);
      pen.closePath();
    }
  }

  private flatOf(arc: number) {
    return this.flats[lineOf(arc)] ?? NOWHERE;
  }

  private drawLines(pen: Pen, isCoast: boolean) {
    pen.beginPath();
    for (const [place, line] of this.lines.entries()) {
      const flat = this.flats[place];
      if (flat?.isSeen !== true || line.isCut || line.isCoast !== isCoast) continue;
      const { x, y } = startOf(flat, false);
      pen.moveTo(x, y);
      follow(pen, flat, false);
    }
  }

  private drawNet(pen: Pen, turned: Turned) {
    pen.beginPath();
    for (const { vectors, flat } of this.net) {
      flatten(vectors, turned, flat);
      const { x, y } = startOf(flat, false);
      pen.moveTo(x, y);
      follow(pen, flat, false);
    }
    stroke(pen, NET, 1);
  }

  // why: an island state is thinner than its own outline, and nobody would know that there is something to press.
  private drawDot(pen: Pen, land: Land, { camera, frame }: Sight) {
    const spot = spotOf(land.middle, camera, frame);
    if (!spot.isFront) return;
    const size = Math.min(2, Math.sqrt(camera.zoom)) * DOT;
    if (land.reach * turnedTo({ camera, frame }).radius >= size) return;
    circle(pen, spot, size);
    fill(pen, tintOf(land));
    stroke(pen, INK, 1.4);
  }

  private mark(pen: Pen, land: Land, { camera, frame }: Sight, tone: Tone | undefined) {
    const spot = spotOf(land.middle, camera, frame);
    if (tone === undefined || !this.isSeen(land)) return;
    pen.lineJoin = "round";
    this.trace(pen, land);
    stroke(pen, INK, 5);
    fill(pen, TONES[tone]);
    if (!spot.isFront || land.reach * turnedTo({ camera, frame }).radius >= HALO) return;
    circle(pen, spot, HALO);
    stroke(pen, INK, 7);
    stroke(pen, TONES[tone], 3.5);
  }
}
