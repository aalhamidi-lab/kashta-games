import { describe, expect, it } from "vitest";

import { cameraForAnswer } from "#web/globe/overview.ts";
import { keptIn, layOut, type Pin } from "#web/globe/pin-layout.ts";
import { radiusIn, spotOf, type Frame } from "#web/globe/sphere.ts";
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
  return found.map((land, order) => {
    const { x, y } = spotOf(land.middle, camera, frame);
    return {
      at: { x: x - frame.width / 2, y: y - frame.height / 2 },
      reach: land.reach * radiusIn(frame, camera.zoom),
      size: order === 0 ? tag : face,
      isAnswer: order === 0,
    };
  });
};

const boxes = (pins: Pin[], frame: Frame) =>
  layOut(pins, frame).map((aside, order) => {
    const { at, size } = pins[order] ?? { at: { x: 0, y: 0 }, size: frame };
    const { x, y } = keptIn(frame, { x: at.x + aside.x, y: at.y + aside.y }, size);
    return { x, y, size };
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

  it("make way for a country that someone pressed above the answer", () => {
    const below = layOut(pinsFor("JO", ["SY"], PHONE), PHONE.frame)[0];
    const above = layOut(pinsFor("JO", ["SA"], PHONE), PHONE.frame)[0];
    expect(below?.y).toBeGreaterThan(0);
    expect(above?.y).toBeLessThan(0);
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
      const away = Math.abs((name?.y ?? 0) - (pins[0]?.at.y ?? 0)) - PHONE.tag.height / 2;
      expect([answer, away > 8]).toEqual([answer, true]);
    }
  });

  it("stay inside of the picture", () => {
    const { frame, face } = PHONE;
    const { x, y } = keptIn(frame, { x: -900, y: 20 }, face);
    expect([x - face.width / 2 > -frame.width / 2, y]).toEqual([true, 20]);
  });
});
