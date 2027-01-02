import { bundledBank } from "#content/bundled.ts";
import { COUNTRIES } from "#content/countries.ts";
import { advance, DEFAULT_SETTINGS, newGame, nextWake, play, SURE_MS, viewFor } from "#game/index.ts";
import type { Command, Game, GameView, Refusal, RoundKind, Segment, Settings } from "#game/index.ts";

const HOST = "host-phone";
const START = 1_800_000_000_000;

export const seededRandom = (seed: number) => {
  const state = { value: seed };
  return () => {
    state.value = (state.value * 48_271 + 1) % 2_147_483_647;
    return state.value / 2_147_483_647;
  };
};

interface Options {
  seed?: number;
  settings?: Partial<Settings>;
  removed?: Segment[];
  // why: a game that an older release left is played on from where it stood.
  from?: { game: Game; now: number };
}

// what: a table of pretend phones around the real engine, with a clock the test moves by hand.
export const setTable = ({ seed = 7, settings = {}, removed = [], from }: Options = {}) => {
  const random = seededRandom(seed);
  const bank = { ...bundledBank, removed };
  const present = new Set<string>([HOST]);
  const table = {
    game: from?.game ?? newGame({ ...DEFAULT_SETTINGS, ...settings }, [HOST]),
    now: from?.now ?? START,
    // why: in a game that goes on, the ids it has given out already must not come again.
    ids: from === undefined ? 0 : 1_000_000,
    isHostAway: false,
    settled: { ask: "", devices: new Set<string>() },
    compared: [] as string[][] | null,
  };

  const context = () => ({
    now: table.now,
    bank,
    random,
    newId: () => {
      table.ids += 1;
      return `id${table.ids}`;
    },
    present,
    connected: present,
    isHostAway: table.isHostAway,
    settled: table.settled,
    compared: table.compared,
  });
  const actor = (device: string) => ({ device, isHost: table.game.hosts.includes(device) });

  const act = (device: string, command: Command): Refusal | null => {
    const outcome = play(table.game, actor(device), command, context());
    if (typeof outcome === "string") return outcome;
    table.game = outcome;
    return null;
  };

  const settle = () => {
    table.game = advance(table.game, context());
  };

  return {
    bank,
    countries: COUNTRIES,
    present,
    act,
    settle,
    context,
    host: (command: Command) => act(HOST, command),
    get game() {
      return table.game;
    },
    get now() {
      return table.now;
    },
    set isHostAway(isAway: boolean) {
      table.isHostAway = isAway;
    },
    set compared(groups: string[][] | null) {
      table.compared = groups;
    },
    // why: the server wakes at every moment something is due, so waiting has to pass through each of them.
    wait: (ms: number) => {
      const end = table.now + ms;
      for (let at = nextWake(table.game); at !== null && at <= end; at = nextWake(table.game)) {
        table.now = Math.max(table.now, at);
        settle();
      }
      table.now = end;
      settle();
    },
    // why: a phone says that nothing it had for this question is still on its way, and the table need not wait for it.
    nothingMore: (...devices: string[]) => {
      const { stage } = table.game;
      const ask = stage?.kind === "round" ? stage.ask.id : "";
      const before = table.settled.ask === ask ? table.settled.devices : [];
      table.settled = { ask, devices: new Set([...before, ...devices]) };
      settle();
    },
    sleep: (ms: number) => {
      table.now += ms;
      settle();
    },
    // what: jumps to the next moment something happens by itself, and returns false once nothing will.
    untilNext: () => {
      const at = nextWake(table.game);
      if (at === null) return false;
      table.now = Math.max(table.now, at);
      settle();
      return true;
    },
    join: (...names: string[]) => {
      for (const name of names) {
        present.add(name);
        act(name, { type: "join", name, isReturning: false });
      }
    },
    // why: only a table around the phone of the host takes names.
    seat: (...names: string[]) => {
      if (names.length > 0) act(HOST, { type: "way", isOnePhone: true });
      for (const name of names) {
        const refusal = act(HOST, { type: "seat", name });
        if (refusal !== null) throw new Error(refusal);
      }
    },
    drop: (device: string) => {
      present.delete(device);
      settle();
    },
    view: (device: string): GameView => viewFor(table.game, actor(device), context()),
    points: () => table.game.people.map(({ points }) => points),
    // why: the points of a lap that others still wait for are not among the points of a person yet.
    earned: (id: string) =>
      table.game.ledger.filter(({ person }) => person === id).reduce((sum, { points }) => sum + points, 0),
  };
};

export type Table = ReturnType<typeof setTable>;

export const askOn = (table: Table) => {
  const { stage } = table.game;
  if (stage?.kind !== "round") throw new Error("no round on stage");
  return stage.ask;
};

export const choiceOn = (table: Table) => {
  const ask = askOn(table);
  if (ask.kind !== "choice" || ask.right === null) throw new Error("no question on stage");
  return { ...ask, right: ask.right, wrong: ask.right === 0 ? 1 : 0 };
};

export const rightLetters = ({ tiles, place }: { tiles: string[]; place: string }) => {
  const left = tiles.map((tile, at) => ({ tile, at }));
  return Array.from(place.replaceAll(" ", "")).map(letter => {
    const found = left.findIndex(({ tile }) => tile === letter);
    return left.splice(found, 1)[0]?.at ?? -1;
  });
};

export const rightOrder = ({ tiles, halves }: { tiles: string[]; halves: string[] }) => {
  const left = tiles.map((tile, place) => ({ tile, place }));
  return halves
    .join(" ")
    .split(" ")
    .map(word => {
      const found = left.findIndex(({ tile }) => tile === word);
      return left.splice(found, 1)[0]?.place ?? -1;
    });
};

export const turnOn = (table: Table) => {
  const { stage } = table.game;
  if (stage?.kind !== "turn") throw new Error("no turn on stage");
  return stage;
};

const firstMoment = ({ opensAt, ...ask }: ReturnType<typeof askOn>) =>
  ask.kind === "sure" ? opensAt - SURE_MS : opensAt;

export const openRound = (table: Table, segment: RoundKind) => {
  table.host({ type: "segment", segment });
  table.host({ type: "startRound" });
  table.wait(firstMoment(askOn(table)) - table.now);
};
