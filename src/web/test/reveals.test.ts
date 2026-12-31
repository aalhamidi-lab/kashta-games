import { describe, expect, it } from "vitest";

import type { PersonView } from "#game/index.ts";
import { reckoningOf } from "#web/stage/sure/reckoning.ts";

const person = (name: string, points: number): PersonView => ({
  id: name,
  name,
  face: 0,
  points,
  isGone: false,
  hasPhone: true,
  isHere: true,
  isHost: false,
  held: 0,
});

describe("the results of a bet", () => {
  it("come out from the least at stake to the most, so that the order tells nothing of who was right", () => {
    const people = [person("سعد", 0), person("نورة", 0), person("خالد", 0)];
    const awards = [
      { person: "نورة", points: 20 },
      { person: "خالد", points: 5 },
      { person: "سعد", points: -7 },
    ];
    const told = reckoningOf(
      {
        awards,
        sure: Object.fromEntries([
          ["سعد", 10],
          ["نورة", 20],
          ["خالد", 5],
        ]),
      },
      people
    );
    expect(told.map(one => [one.person.name, one.stake, one.points])).toEqual([
      ["خالد", 5, 5],
      ["سعد", 10, -7],
      ["نورة", 20, 20],
    ]);
  });
});
