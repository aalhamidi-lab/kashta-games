import { anchorOf } from "#web/globe/anchor.ts";
import type { Sight } from "#web/globe/halo.ts";
import type { Goal } from "#web/globe/live-globe.ts";
import { crowdedIn, layOut, standsAt } from "#web/globe/pin-layout.ts";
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
  arrange(goal: Goal, sight: Sight) {
    const all = this.pins().map(({ pin }) => pin);
    for (const pin of all) pin.removeAttribute("data-bare");
    const crowded = this.seatAll(goal, sight);
    if (crowded.length === 0) return;
    for (const pin of crowded) pin.setAttribute("data-bare", "");
    // why: without those names there is usually room for the rest, and when there is not, only the faces stay.
    if (this.seatAll(goal, sight).length === 0) return;
    for (const pin of all) pin.setAttribute("data-bare", "");
    this.seatAll(goal, sight);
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

  private seatAll({ country }: Goal, sight: Sight) {
    const all = this.pins().map(({ pin, land }) => {
      const anchor = anchorOf(land, sight);
      // why: the arrow of a far one is part of its width, so it has to be there before anyone measures.
      pin.toggleAttribute("data-far", anchor.isFar);
      const size = { width: pin.offsetWidth, height: pin.offsetHeight };
      return { anchor, pin, size, holds: holdsOf(pin, land.id === country) } as const;
    });
    const asides = layOut(all, sight.frame);
    for (const [place, aside] of asides.entries()) {
      const { pin, size } = all[place] ?? {};
      if (pin === undefined || size === undefined) continue;
      this.seats.set(pin, { aside, size });
      pin.dataset.side = aside.y > 0 ? "below" : "above";
    }
    return crowdedIn(all, asides, sight.frame).flatMap(place => all[place]?.pin ?? []);
  }

  private pins() {
    return Array.from(this.board.querySelectorAll<HTMLElement>("[data-at]")).flatMap(pin => {
      const land = this.lands.get(pin.dataset.at ?? "");
      return land === undefined ? [] : [{ pin, land }];
    });
  }
}
