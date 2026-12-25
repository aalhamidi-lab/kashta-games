import { describe, expect, it } from "vitest";

import type { PersonView } from "#game/index.ts";
import { podiumOf } from "#web/poster/podium.ts";

const person = (name: string, points: number, isGone = false): PersonView => ({
  id: name,
  name,
  face: 0,
  points,
  isGone,
  hasPhone: true,
  isHere: true,
  isHost: false,
});

const stepsFor = (...people: PersonView[]) =>
  podiumOf(people).map(step => [step.place, step.points, step.people.map(({ name }) => name)]);

describe("the podium in the picture of an evening", () => {
  it("holds the best three amounts, and equal points share a step", () => {
    const table = [person("سعد", 30), person("نورة", 90), person("خالد", 30), person("هيا", 10), person("ريم", 5)];
    expect(stepsFor(...table)).toEqual([
      [1, 90, ["نورة"]],
      [2, 30, ["سعد", "خالد"]],
      [3, 10, ["هيا"]],
    ]);
  });

  it("has no step for nothing, nor for whoever left", () => {
    expect(stepsFor(person("سعد", 0), person("نورة", 20), person("خالد", 50, true))).toEqual([[1, 20, ["نورة"]]]);
    expect(stepsFor(person("سعد", 0))).toEqual([]);
  });
});
