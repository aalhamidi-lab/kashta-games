import { atTable, isDismissed, type Game } from "#game/index.ts";
import { CLOSE } from "#protocol/messages.ts";

// what: a game with a number on its door shows nothing to a phone that has not been let in.
export interface Door {
  key: string | null;
  letIn: string[];
}

export const OPEN_DOOR: Door = { key: null, letIn: [] };

const MOST_LET_IN = 300;

// why: whoever gave a name keeps their place, also while everyone plays around one phone.
const phonesOf = (game: Game) =>
  atTable(game).flatMap(({ device, kept }) => [device, kept ?? null].filter(phone => phone !== null));

export const doorWith = (game: Game, key: string | null): Door =>
  key === null ? OPEN_DOOR : { key, letIn: phonesOf(game) };

interface Guarded {
  game: Game;
  door: Door;
}

export const isIn = ({ game, door }: Guarded, device: string) => {
  if (game.hosts.includes(device)) return true;
  if (door.key === null) return phonesOf(game).includes(device);
  return door.letIn.includes(device) && !isDismissed(game, device);
};

export const isShutOut = (guarded: Guarded, device: string) => guarded.door.key !== null && !isIn(guarded, device);

export const withGuest = (door: Door, device: string): Door =>
  door.key === null || door.letIn.includes(device)
    ? door
    : { ...door, letIn: [...door.letIn, device].slice(-MOST_LET_IN) };

export const refusalFor = (guarded: Guarded | null, device: string, key: string | null) => {
  if (guarded === null) return CLOSE.noRoom;
  const { door, game } = guarded;
  if (door.key === null) return null;
  if (isDismissed(game, device)) return CLOSE.sentOut;
  if (key === null) return CLOSE.locked;
  return key === door.key ? null : CLOSE.wrongKey;
};

// what: why an open line has to end now, or null when it may stay.
export const shutOutFor = (guarded: Guarded, device: string) =>
  isShutOut(guarded, device) ? refusalFor(guarded, device, null) : null;

export const playersOf = (game: Game): ReadonlySet<string> =>
  new Set([...game.hosts, ...atTable(game).flatMap(({ device }) => device ?? [])]);
