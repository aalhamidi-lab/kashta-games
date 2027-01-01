import { describe, expect, it } from "vitest";

import { upgradeGame, type GameOf204 } from "#game/index.ts";
import raw from "#game/test/games-of-204.json" with { type: "json" };
import { setTable } from "#game/test/table.ts";
import type { Closing } from "#game/types.ts";

interface Saved {
  now: number;
  game: GameOf204;
}

// why: release 2.04 itself wrote these, in the middle of play.
const SAVED: unknown = raw;
const { rated, onePhone, mixed } = SAVED as Record<"rated" | "onePhone" | "mixed", Saved>;

const goOn = ({ now, game }: Saved) => setTable({ from: { now, game: upgradeGame(game) } });
const standings = ({ people }: Pick<GameOf204, "people">) =>
  people.map(({ id, name, points }) => ({ id, name, points }));

const askFor = (table: ReturnType<typeof setTable>) => {
  table.host({ type: "segment", segment: "quiz" });
  table.host({ type: "startRound" });
  return table.game.stage?.kind;
};

describe("a game that release 2.04 left", () => {
  it.each([rated, onePhone, mixed])("keeps everyone's points and takes the next question", saved => {
    const table = goOn(saved);
    expect(standings(table.game)).toEqual(standings(saved.game));
    expect(table.game.ledger).toEqual(saved.game.ledger);
    expect(askFor(table)).toBe("round");
  });

  it("gives a turn that was cut back to whoever had it, and holds the points of the lap", () => {
    const { stage, laps } = rated.game;
    const speaker = stage?.kind === "turn" ? stage.speaker : "nobody";
    const table = goOn(rated);
    expect(table.game.stage).toBeNull();
    expect(table.game.laps.wisdom).toMatchObject({ members: laps.wisdom?.members, first: speaker });
  });

  it("goes on around one phone with everyone in it", () => {
    const { isOnePhone, people } = goOn(onePhone).game;
    expect(isOnePhone).toBe(true);
    expect(people.filter(({ isGone }) => !isGone)).toHaveLength(people.length);
  });

  it("puts a name without a phone away among phones, and brings it back with its points", () => {
    const table = goOn(mixed);
    expect(table.game.people.at(-1)).toMatchObject({ isGone: true, points: 10 });
    table.host({ type: "way", isOnePhone: true });
    expect(table.game.people.at(-1)).toMatchObject({ isGone: false, points: 10 });
  });

  it("stays at the crowning, with the box that was open", () => {
    const stage: Closing = {
      kind: "closing",
      id: "evening",
      isRevealed: true,
      calledAt: 0,
      boxes: ["أ", "ب", "ج"],
      box: 1,
      openedAt: null,
    };
    const { stage: after } = upgradeGame({ ...rated.game, segment: "closing", stage });
    expect(after).toMatchObject({ kind: "closing", box: 1, openedAt: 0 });
  });

  it("is played around one phone where there is no room, also before anyone sits", () => {
    expect(upgradeGame({ ...rated.game, people: [] }, true).isOnePhone).toBe(true);
    expect(upgradeGame({ ...rated.game, people: [] }).isOnePhone).toBe(false);
  });
});
