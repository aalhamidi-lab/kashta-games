import type { Goal } from "#web/globe/live-globe.ts";
import type { Sight } from "#web/globe/pick.ts";
import { keptIn, layOut } from "#web/globe/pin-layout.ts";
import { radiusIn, spotOf, type Frame, type Spot } from "#web/globe/sphere.ts";
import type { Land, World } from "#web/globe/world.ts";

const MOST_REACH = 0.1;

interface Seat {
  aside: Spot;
  size: Frame;
}

const inside = ({ x, y }: Spot, { width, height }: Frame) => Math.abs(x) < width / 2 && Math.abs(y) < height / 2;

const anchorOf = ({ middle, reach }: Land, { camera, frame }: Sight) => {
  const radius = radiusIn(frame, camera.zoom);
  const { x, y, isFront } = spotOf(middle, camera, frame);
  const [across, down] = [x - frame.width / 2, y - frame.height / 2];
  // why: whoever pressed on the far side of the earth still has to be seen, so they wait at its rim.
  const out = isFront ? 1 : radius / (Math.hypot(across, down) || 1);
  const most = Math.min(frame.width, frame.height) * MOST_REACH;
  return { at: { x: across * out, y: down * out }, reach: Math.min(most, reach * radius) };
};

// why: whatever stands on the globe is ordinary page, marked with data-at and its country, and moves along with it.
export class PinBoard {
  private readonly board: HTMLElement;
  private readonly lands: Map<string, Land>;
  private readonly seats = new WeakMap<HTMLElement, Seat>();

  constructor(board: HTMLElement, { lands }: World) {
    this.board = board;
    this.lands = new Map(lands.map(land => [land.id, land]));
  }

  // why: they choose their sides for the picture at the end of the flight, so that none jumps about on the way.
  arrange({ country, others }: Goal, sight: Sight) {
    const all = this.pins().map(({ pin, land }) => {
      const { at, reach } = anchorOf(land, sight);
      const size = { width: pin.offsetWidth, height: pin.offsetHeight };
      // why: a phone leaves out whoever pressed far from what it shows, and never its own press.
      const isShown = land.id === country || others.includes(land.id) || inside(at, sight.frame);
      return { pin, at, reach, size, isShown, isAnswer: "answerTag" in pin.dataset };
    });
    const shown = all.filter(({ isShown }) => isShown).sort((a, b) => Number(b.isAnswer) - Number(a.isAnswer));
    for (const [place, aside] of layOut(shown, sight.frame).entries()) {
      const { pin, size } = shown[place] ?? {};
      if (pin === undefined || size === undefined) continue;
      this.seats.set(pin, { aside, size });
      pin.dataset.side = aside.y > 0 ? "below" : "above";
    }
  }

  move(sight: Sight) {
    for (const { pin, land } of this.pins()) {
      const { x, y } = this.spotFor(pin, anchorOf(land, sight).at, sight.frame);
      pin.style.setProperty("--x", `${x}px`);
      pin.style.setProperty("--y", `${y}px`);
      pin.style.setProperty("--shows", "visible");
    }
  }

  private spotFor(pin: HTMLElement, at: Spot, frame: Frame) {
    const seat = this.seats.get(pin);
    if (seat === undefined) return at;
    return keptIn(frame, { x: at.x + seat.aside.x, y: at.y + seat.aside.y }, seat.size);
  }

  private pins() {
    return Array.from(this.board.querySelectorAll<HTMLElement>("[data-at]")).flatMap(pin => {
      const land = this.lands.get(pin.dataset.at ?? "");
      return land === undefined ? [] : [{ pin, land }];
    });
  }
}
