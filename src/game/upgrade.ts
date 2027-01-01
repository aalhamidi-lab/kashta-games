import { leaveStage } from "#game/leave-stage.ts";
import { newGame } from "#game/new-game.ts";
import { NO_PARTS } from "#game/parts.ts";
import { atTable } from "#game/people.ts";
import type { Closing, Game, Person } from "#game/types.ts";
import { aroundOne } from "#game/way.ts";

// what: a game as release 2.04 kept it, which knew neither the two ways of playing nor what each title is for.
export type GameOf204 = Omit<Game, "isOnePhone" | "diary" | "people"> & {
  people: (Omit<Person, "parts"> & { parts: Partial<Person["parts"]> })[];
};

// why: two phones at the table meant that everyone who had one played on it, and a name beside them cannot go on so.
const isAroundOnePhone = (people: Pick<Person, "device">[]) =>
  people.some(({ device }) => device === null) && people.filter(({ device }) => device !== null).length < 2;

const withNamesPutAway = (game: Game): Game => ({
  ...game,
  people: game.people.map(person =>
    person.isGone || person.device !== null ? person : { ...person, isGone: true, kept: null }
  ),
});

// why: a box that was open stays open, and its moment is long past.
const sameClosing = (stage: Closing): Closing => ({ ...stage, openedAt: stage.box === null ? null : 0 });

const withStageClosed = (game: Game): Game =>
  game.stage?.kind === "closing" ? { ...game, stage: sameClosing(game.stage) } : { ...leaveStage(game), stage: null };

// why: a table that comes back after a release finds its people, points and laps, and only starts its question again.
export const upgradeGame = (old: GameOf204, isSolo = false): Game => {
  const fresh = newGame(old.settings, old.hosts);
  const people = old.people.map(person => ({ ...person, parts: { ...NO_PARTS, ...person.parts } }));
  const game = withStageClosed({ ...fresh, ...old, people, used: { ...fresh.used, ...old.used } });
  if (!isSolo && !isAroundOnePhone(atTable(game))) return withNamesPutAway(game);
  return aroundOne({ ...game, isOnePhone: true });
};
