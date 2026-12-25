import { describe, expect, it } from "vitest";

import { anchorOf } from "#web/globe/anchor.ts";
import { cameraForAnswer } from "#web/globe/overview.ts";
import { crowdedIn, layOut, standsAt, type Pin } from "#web/globe/pin-layout.ts";
import type { Frame } from "#web/globe/sphere.ts";
import raw from "#web/globe/world.json";
import { worldFrom } from "#web/globe/world.ts";

const PHONE = { frame: { width: 356, height: 246 }, tag: { width: 118, height: 53 }, face: { width: 52, height: 53 } };
const TV = { frame: { width: 735, height: 590 }, tag: { width: 280, height: 123 }, face: { width: 130, height: 146 } };

const lands = new Map(worldFrom(raw).lands.map(land => [land.id, land]));

const pinsFor = (answer: string, pressed: string[], { frame, tag, face }: typeof PHONE): Pin[] => {
  const found = [answer, ...pressed].flatMap(id => lands.get(id) ?? []);
  const [right] = found;
  if (right === undefined) throw new Error(`${answer} is not drawn`);
  const others = found.slice(1).map(({ place }) => place);
  const camera = cameraForAnswer(right, others, frame);
  return found.map((land, order) => ({
    anchor: anchorOf(land, { camera, frame }),
    size: order === 0 ? tag : face,
    holds: order === 0 ? "answer" : "missed",
  }));
};

const boxes = (pins: Pin[], frame: Frame) =>
  layOut(pins, frame).flatMap((aside, order) => {
    const pin = pins[order];
    return pin === undefined ? [] : [{ ...standsAt(pin, aside, frame), size: pin.size }];
  });

const hiddenShare = (all: ReturnType<typeof boxes>) => {
  const share = all.flatMap((one, place) =>
    all.slice(place + 1).map(other => {
      const across = (one.size.width + other.size.width) / 2 - Math.abs(one.x - other.x);
      const down = (one.size.height + other.size.height) / 2 - Math.abs(one.y - other.y);
      return (Math.max(0, across) * Math.max(0, down)) / (other.size.width * other.size.height);
    })
  );
  return Math.max(0, ...share);
};

describe("the names and faces on the globe", () => {
  const crowds: [string, string[]][] = [
    ["KW", ["EG", "YE", "DZ"]],
    ["JO", ["SY", "IQ", "EG"]],
    ["PS", ["JO", "SY", "LB"]],
    ["BH", ["QA", "AE", "KW"]],
    ["BE", ["NL", "LU", "DE", "FR"]],
  ];

  it.each(crowds)("stand apart around %s, on a phone and on a television", (answer, pressed) => {
    for (const screen of [PHONE, TV]) {
      expect(hiddenShare(boxes(pinsFor(answer, pressed, screen), screen.frame))).toBeLessThan(0.12);
    }
  });

  it("keep the name of the answer off the country that someone pressed beside it", () => {
    for (const [answer, pressed] of [
      ["JO", "SY"],
      ["JO", "SA"],
      ["LB", "SY"],
      ["KW", "IQ"],
      ["TN", "LY"],
    ] as const) {
      const pins = pinsFor(answer, [pressed], PHONE);
      const [name] = boxes(pins, PHONE.frame);
      const at = pins[1]?.anchor.at ?? { x: 0, y: 0 };
      const isOver =
        Math.abs((name?.x ?? 0) - at.x) < PHONE.tag.width / 2 && Math.abs((name?.y ?? 0) - at.y) < PHONE.tag.height / 2;
      expect([answer, pressed, isOver]).toEqual([answer, pressed, false]);
    }
  });

  it("never put the name of the answer over the answer itself", () => {
    for (const [answer, pressed] of [
      ["KW", "IQ"],
      ["CU", "JM"],
      ["QA", "SA"],
      ["MT", "TN"],
    ] as const) {
      const pins = pinsFor(answer, [pressed], PHONE);
      const [name] = boxes(pins, PHONE.frame);
      const away = Math.abs((name?.y ?? 0) - (pins[0]?.anchor.at.y ?? 0)) - PHONE.tag.height / 2;
      expect([answer, away > 8]).toEqual([answer, true]);
    }
  });

  it("wait inside of the edge for a country out of the picture, each in a place of its own", () => {
    for (const screen of [PHONE, TV]) {
      const pins = pinsFor("AZ", ["GE", "TR", "BR", "VE", "CN", "JP"], screen);
      const { width, height } = screen.frame;
      const stands = boxes(pins, screen.frame);
      const far = stands.filter((_, order) => pins[order]?.anchor.isFar);
      expect(far.length).toBe(4);
      for (const { x, y, size } of far) {
        expect(width / 2 - Math.abs(x) - size.width / 2).toBeGreaterThan(0);
        expect(height / 2 - Math.abs(y) - size.height / 2).toBeGreaterThan(0);
      }
      expect(hiddenShare(stands)).toBeLessThan(0.05);
    }
  });

  it("know which of them lost their place to another, and leave the answer its name", () => {
    const [one, other] = pinsFor("AZ", ["BR", "JP"], PHONE).slice(1);
    const [answer] = pinsFor("AZ", [], PHONE);
    if (one === undefined || other === undefined || answer === undefined) throw new Error("no pins");
    const middle = { x: 0, y: 0 };
    const spots = (pins: Pin[]) => layOut(pins, PHONE.frame);
    expect(crowdedIn([one, one], [middle, middle], PHONE.frame)).toEqual([0, 1]);
    expect(crowdedIn([answer, one, other], spots([answer, one, other]), PHONE.frame)).toEqual([]);
    const tiny = { width: 130, height: 80 };
    const crowd = [answer, one, other, one, other];
    expect(crowdedIn(crowd, spots(crowd), tiny)).not.toContain(0);
    expect(
      crowdedIn(
        crowd,
        crowd.map(() => middle),
        tiny
      )
    ).toEqual([1, 2, 3, 4]);
  });
});
