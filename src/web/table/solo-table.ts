import * as v from "valibot";

import type { Bank } from "#content/schema.ts";
import {
  advance,
  newGame,
  nextWake,
  play,
  upgradeGame,
  viewFor,
  type Command,
  type Game,
  type GameOf204,
  type Settings,
} from "#game/index.ts";
import { newKey } from "#web/new-key.ts";
import { readSaved, save } from "#web/saved.ts";
import { closingAsk } from "#web/table/closing-ask.ts";
import { InkBoard } from "#web/table/ink-board.ts";
import { Store } from "#web/table/store.ts";
import type { Table, TableState } from "#web/table/table.ts";

const SAVED_AS = "solo-game";
const SAVED_VERSION = 26;
const VERSION_OF_204 = 22;
const CLOSED_MS = 700;
const THIS_PHONE = "this-phone";
const HOST = { device: THIS_PHONE, isHost: true };

const isObject = (game: unknown) => typeof game === "object" && game !== null;

const SavedGameSchema = v.variant("version", [
  v.object({ version: v.literal(SAVED_VERSION), game: v.custom<Game>(isObject) }),
  v.object({ version: v.literal(VERSION_OF_204), game: v.custom<GameOf204>(isObject) }),
]);

const savedGame = () => {
  const saved = readSaved(SAVED_AS, SavedGameSchema);
  try {
    return saved?.version === VERSION_OF_204 ? upgradeGame(saved.game, true) : (saved?.game ?? null);
  } catch {
    return null;
  }
};

// what: the same rules as a room, run by this phone alone and kept on it.
export class SoloTable implements Table {
  readonly isSolo = true;
  readonly ink = new InkBoard(() => undefined);
  private readonly bank: Bank;
  private readonly store: Store<TableState>;
  private game: Game;
  private alarm: number | undefined;
  private settling: number | undefined;
  private settled = { ask: "", devices: new Set([THIS_PHONE]) };

  constructor(bank: Bank, settings: Settings) {
    this.bank = bank;
    const saved = savedGame();
    this.game = saved !== null && this.isReadable(saved) ? saved : newGame(settings, [THIS_PHONE], true);
    this.store = new Store<TableState>(this.state());
  }

  readonly subscribe = (listener: () => void) => this.store.subscribe(listener);
  readonly getState = () => this.store.get();
  readonly now = () => Date.now();

  readonly act = (command: Command) => {
    const outcome = play(this.game, HOST, command, this.context());
    if (typeof outcome === "string") return Promise.resolve(outcome);
    this.update(outcome);
    return Promise.resolve(null);
  };

  readonly open = () => {
    document.addEventListener("visibilitychange", this.wake);
    this.wake();
  };

  readonly close = () => {
    document.removeEventListener("visibilitychange", this.wake);
    window.clearTimeout(this.alarm);
    window.clearTimeout(this.settling);
    this.ink.close();
  };

  private readonly wake = () => {
    this.update(advance(this.game, this.context()));
  };

  private update(game: Game) {
    this.game = game;
    save(SAVED_AS, { version: SAVED_VERSION, game });
    this.store.set(this.state());
    window.clearTimeout(this.alarm);
    const wake = nextWake(game);
    if (wake !== null) this.alarm = window.setTimeout(this.wake, Math.max(0, wake - Date.now()));
    this.settle();
  }

  // why: nothing travels here, but the word that the time is up is still to be seen for a moment.
  private settle() {
    window.clearTimeout(this.settling);
    const { view } = this.getState();
    const closing = view === null ? null : closingAsk(view);
    if (closing === null || closing.id === this.settled.ask) return;
    this.settling = window.setTimeout(() => {
      this.settled = { ...this.settled, ask: closing.id };
      this.wake();
    }, CLOSED_MS);
  }

  // why: a game saved by an older page may no longer fit, and a new one is better than a page that never opens.
  private isReadable(game: Game) {
    try {
      viewFor(game, HOST, this.context());
      return true;
    } catch {
      return false;
    }
  }

  private state(): TableState {
    const view = viewFor(this.game, HOST, this.context());
    return { link: "live", view, code: "", key: null, watchers: { phones: 0, screens: 0 }, isSpeaker: true };
  }

  private context() {
    return {
      now: Date.now(),
      bank: this.bank,
      random: Math.random,
      newId: newKey,
      present: new Set<string>(),
      connected: new Set<string>(),
      isHostAway: false,
      settled: this.settled,
      compared: [],
    };
  }
}
