import { describe, expect, test } from "bun:test";

import { DEFAULT_SETTINGS } from "@/modules/content";
import type { Game, Seat } from "@/modules/game/game.types";
import { newGame, reseated } from "@/modules/game/new-game";

const SEATS: Seat[] = [
  { pid: "p1", name: "saad", manual: false },
  { pid: "p2", name: "noura", manual: true },
];

const seated = (): Game => {
  const game = reseated(newGame(), SEATS, DEFAULT_SETTINGS);
  if (game === null) throw new Error("nobody was seated");
  return game;
};

describe("seating players", () => {
  test("a guest plays by name without counting as a phone", () => {
    expect(seated()).toMatchObject({ roster: ["saad", "noura"], manual: ["noura"], devs: 1 });
  });

  test("nothing changes, so nothing is saved, until the players or the labels do", () => {
    expect(reseated(seated(), SEATS, DEFAULT_SETTINGS)).toBeNull();
    expect(reseated(seated(), SEATS.slice(1), DEFAULT_SETTINGS)?.roster).toEqual(["noura"]);
    expect(reseated(seated(), SEATS, { ...DEFAULT_SETTINGS, title: "لمّة العيد" })?.title).toBe("لمّة العيد");
    expect(reseated(seated(), SEATS, { ...DEFAULT_SETTINGS, slots: 9 })?.slots).toBe(9);
  });

  test("a guest who takes over someone's phone is noticed even though the count stays", () => {
    const swapped: Seat[] = [
      { pid: "p1", name: "saad", manual: true },
      { pid: "p2", name: "noura", manual: false },
    ];
    expect(reseated(seated(), swapped, DEFAULT_SETTINGS)?.manual).toEqual(["saad"]);
  });
});
