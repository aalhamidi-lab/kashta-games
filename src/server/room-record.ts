import {
  advance,
  newGame,
  nextWake,
  play,
  upgradeGame,
  type Command,
  type Context,
  type Game,
  type GameOf204,
  type Refusal,
  type Settings,
  type Settled,
} from "#game/index.ts";
import { OPEN_DOOR, type Door } from "#server/door.ts";

const RECORD_VERSION = 26;
const VERSION_OF_204 = 22;
export const GRACE_MS = 15_000;
export const HOST_AWAY_MS = 60_000;
const DAY_MS = 86_400_000;
export const IDLE_MS = 30 * DAY_MS;
const REMEMBERED_MOVES = 200;

export interface RoomRecord {
  version: typeof RECORD_VERSION;
  code: string;
  // why: the host may have chosen another code for people to see.
  shownCode: string;
  game: Game;
  door: Door;
  touchedAt: number;
  hostSeenAt: number;
  here: string[];
  // why: a phone that locks or changes network comes back in seconds, so it keeps its place until the grace ends.
  leftAt: Record<string, number>;
  // why: a phone repeats a move until it hears back, and a repeated move must not count twice.
  handled: string[];
}

export type Tools = Pick<Context, "bank" | "random" | "newId">;

export interface Moment {
  now: number;
  connected: ReadonlySet<string>;
  settled: Settled;
  compared: Context["compared"];
}

export const newRecord = (code: string, settings: Settings, device: string, now: number): RoomRecord => ({
  version: RECORD_VERSION,
  code,
  shownCode: code,
  game: newGame(settings, [device]),
  door: OPEN_DOOR,
  touchedAt: now,
  hostSeenAt: now,
  here: [],
  leftAt: {},
  handled: [],
});

interface RecordOf204 extends Omit<RoomRecord, "version" | "game" | "door"> {
  version: typeof VERSION_OF_204;
  game: GameOf204;
}

export type SavedRecord = RoomRecord | RecordOf204;

// why: a table that stops for the night comes back to its points, also when a release came out in between.
export const openRecord = (saved: SavedRecord | undefined): RoomRecord | null => {
  if (saved?.version === RECORD_VERSION) return saved;
  if (saved?.version !== VERSION_OF_204) return null;
  return { ...saved, version: RECORD_VERSION, game: upgradeGame(saved.game), door: OPEN_DOOR };
};

const isHostAmong = ({ game }: RoomRecord, devices: ReadonlySet<string>) => game.hosts.some(host => devices.has(host));

export const contextFor = (
  record: RoomRecord,
  { now, connected, settled, compared }: Moment,
  tools: Tools
): Context => ({
  ...tools,
  now,
  connected,
  settled,
  compared,
  present: new Set([...connected, ...Object.keys(record.leftAt)]),
  isHostAway: !isHostAmong(record, connected) && now >= record.hostSeenAt + HOST_AWAY_MS,
});

// why: comparing who was here with who is here now also catches phones lost while the server itself restarted.
const withPhones = (record: RoomRecord, { now, connected }: Moment): RoomRecord => {
  const justLeft = record.here.filter(device => !connected.has(device)).map(device => [device, now] as const);
  const stillAway = Object.entries(record.leftAt).filter(
    ([device, at]) => !connected.has(device) && now < at + GRACE_MS
  );
  return {
    ...record,
    here: [...connected],
    leftAt: Object.fromEntries([...stillAway, ...justLeft]),
    hostSeenAt: isHostAmong(record, new Set(record.here)) ? now : record.hostSeenAt,
  };
};

// what: the record as it should be at this moment. Every change to a room goes through here.
export const catchUp = (record: RoomRecord, moment: Moment, tools: Tools): RoomRecord => {
  const current = withPhones(record, moment);
  return { ...current, game: advance(current.game, contextFor(current, moment, tools)) };
};

interface Move {
  id: string;
  device: string;
  command: Command;
}

interface Received {
  record: RoomRecord;
  refusal: Refusal | null;
}

export const receive = (record: RoomRecord, move: Move, moment: Moment, tools: Tools): Received => {
  const key = `${move.device}:${move.id}`;
  if (record.handled.includes(key)) return { record, refusal: null };

  const current = withPhones(record, moment);
  const actor = { device: move.device, isHost: current.game.hosts.includes(move.device) };
  const outcome = play(current.game, actor, move.command, contextFor(current, moment, tools));
  if (typeof outcome === "string") return { record, refusal: outcome };

  const handled = [...current.handled, key].slice(-REMEMBERED_MOVES);
  return { record: { ...current, game: outcome, handled, touchedAt: moment.now }, refusal: null };
};

export const expiresAt = ({ touchedAt }: RoomRecord) => touchedAt + IDLE_MS;

// why: once somebody holds the first code, changing it would only confuse them. The hosts themselves do not count.
export const isAnyoneIn = ({ game }: RoomRecord) =>
  game.people.some(({ device, kept }) => {
    const phone = device ?? kept ?? null;
    return phone !== null && !game.hosts.includes(phone);
  });

// what: the next moment this room has something to do, even with nobody pressing anything.
export const wakeAt = (record: RoomRecord, { now, connected }: Moment) => {
  const graceEnds = Object.values(record.leftAt).map(at => at + GRACE_MS);
  const isWaitingForHost = connected.size > 0 && !isHostAmong(record, connected);
  const hostEnds = isWaitingForHost ? [record.hostSeenAt + HOST_AWAY_MS] : [];
  const later = [...graceEnds, ...hostEnds].filter(at => at > now);
  return Math.min(nextWake(record.game) ?? Infinity, expiresAt(record), ...later);
};
