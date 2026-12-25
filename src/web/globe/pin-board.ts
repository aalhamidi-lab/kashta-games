import { anchorOf } from "#web/globe/anchor.ts";
import type { Sight } from "#web/globe/halo.ts";
import type { Goal } from "#web/globe/live-globe.ts";
import { layOut, standsAt } from "#web/globe/pin-layout.ts";
import type { Frame, Spot } from "#web/globe/sphere.ts";
import type { Land, World } from "#web/globe/world.ts";

const holdsOf = (pin: HTMLElement, isRight: boolean) => {
  if ("answerTag" in pin.dataset) return "answer";
  return isRight ? "found" : "missed";
};

interface Seat {
  aside: Spot;
  size: Frame;
}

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
      const anchor = anchorOf(land, sight);
      // why: the arrow of a far one is part of its width, so it has to be there before anyone measures.
      pin.toggleAttribute("data-far", anchor.isFar);
      const size = { width: pin.offsetWidth, height: pin.offsetHeight };
      // why: a phone leaves out whoever pressed far from what it shows, and never its own press.
      const isShown = land.id === country || others.includes(land.id) || !anchor.isFar;
      return { anchor, pin, size, isShown, holds: holdsOf(pin, land.id === country) } as const;
    });
    const shown = all.filter(({ isShown }) => isShown);
    for (const [place, aside] of layOut(shown, sight.frame).entries()) {
      const { pin, size } = shown[place] ?? {};
      if (pin === undefined || size === undefined) continue;
      this.seats.set(pin, { aside, size });
      pin.dataset.side = aside.y > 0 ? "below" : "above";
    }
  }

  move(sight: Sight) {
    for (const { pin, land } of this.pins()) {
      const seat = this.seats.get(pin);
      if (seat === undefined) continue;
      const anchor = anchorOf(land, sight);
      const { x, y } = standsAt({ anchor, size: seat.size }, seat.aside, sight.frame);
      pin.style.setProperty("--x", `${x}px`);
      pin.style.setProperty("--y", `${y}px`);
      pin.style.setProperty("--way", `${Math.atan2(anchor.at.y - y, anchor.at.x - x)}rad`);
      pin.style.setProperty("--shows", "visible");
    }
  }

  private pins() {
    return Array.from(this.board.querySelectorAll<HTMLElement>("[data-at]")).flatMap(pin => {
      const land = this.lands.get(pin.dataset.at ?? "");
      return land === undefined ? [] : [{ pin, land }];
    });
  }
}
