import * as v from "valibot";

import type { Bank } from "#content/schema.ts";
import { advance, newGame, nextWake, play, viewFor, type Command, type Game, type Settings } from "#game/index.ts";
import { newKey } from "#web/new-key.ts";
import { readSaved, save } from "#web/saved.ts";
import { Store } from "#web/table/store.ts";
import type { Table, TableState } from "#web/table/table.ts";

const SAVED_AS = "solo-game";
const SAVED_VERSION = 11;
const THIS_PHONE = "this-phone";
const HOST = { device: THIS_PHONE, isHost: true };

const SavedGameSchema = v.object({
  version: v.literal(SAVED_VERSION),
  game: v.custom<Game>(game => typeof game === "object" && game !== null),
});

const savedGame = () => readSaved(SAVED_AS, SavedGameSchema)?.game ?? null;

// what: the same rules as a room, run by this phone alone and kept on it.
export class SoloTable implements Table {
  readonly isSolo = true;
  readonly code = "";
  private readonly bank: Bank;
  private readonly store: Store<TableState>;
  private game: Game;
  private alarm: number | undefined;

  constructor(bank: Bank, settings: Settings) {
    this.bank = bank;
    const saved = savedGame();
    this.game = saved !== null && this.isReadable(saved) ? saved : newGame(settings, [THIS_PHONE]);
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
    return { link: "live", view: viewFor(this.game, HOST, this.context()), isSpeaker: true };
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
    };
  }
}
