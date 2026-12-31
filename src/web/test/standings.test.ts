import { describe, expect, it } from "vitest";

import type { PersonView } from "#game/index.ts";
import { standings } from "#web/stage/results/standings.ts";

const person = (name: string, points: number, isGone = false): PersonView => ({
  id: name,
  name,
  face: 0,
  points,
  isGone,
  hasPhone: true,
  isHere: !isGone,
  isHost: false,
  held: 0,
});

const placesOf = (...people: PersonView[]) => standings(people).map(({ place, person: { name } }) => [place, name]);

describe("the standing", () => {
  it("puts the highest first, and equal points share a place", () => {
    const people = [person("سعد", 10), person("نورة", 30), person("خالد", 10), person("هيا", 0)];
    expect(placesOf(...people)).toEqual([
      [1, "نورة"],
      [2, "سعد"],
      [2, "خالد"],
      [3, "هيا"],
    ]);
  });

  it("keeps whoever left at the end with their points, and gives their place to those who still play", () => {
    const people = [person("سعد", 50, true), person("نورة", 30), person("خالد", 0, true), person("هيا", 0)];
    expect(placesOf(...people)).toEqual([
      [1, "نورة"],
      [2, "هيا"],
      [null, "سعد"],
    ]);
  });
});
