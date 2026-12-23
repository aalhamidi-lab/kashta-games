import type { Observable } from "@legendapp/state";

import type { Saved } from "@/api/host";
import type { Content, Settings } from "@/modules/content";
import type { Answer, Game, Outcome, Rating, Seat, Secret, Segment, Signals } from "@/modules/game";

export type Link = "connecting" | "unreachable" | "live" | "weak" | "missing";

export interface RoomState {
  link: Link;
  game: Game;
  signals: Signals;
  seatsTaken: number;
  me: string | null;
  now: number;
  notice: string | null;
}

type Verdict = Promise<boolean | null>;

export interface PlayerActions {
  answer: (i: number) => Promise<unknown>;
  pick: (i: number) => Verdict;
  guess: (text: string) => Verdict;
  finishTalk: () => Promise<unknown>;
  rate: (value: number) => Promise<unknown>;
}

export interface HostState {
  isLoaded: boolean;
  content: Content;
  seats: Seat[];
}

export interface HostActions {
  selectSegment: (segment: Segment) => void;
  drawTurn: () => void;
  changeTopic: () => void;
  startTalk: () => void;
  stopTalk: () => void;
  startRound: () => Promise<void>;
  revealNow: () => Promise<void>;
  nextPoll: () => void;
  stopRound: () => void;
  givePoints: (name: string) => void;
  undoPoints: () => void;
  clearPoints: () => void;
  changeSettings: (change: Partial<Settings>) => void;
  addGuest: (name: string) => Promise<boolean>;
  removeSeat: (pid: string) => Promise<boolean>;
  clearSeats: () => Promise<boolean>;
  restart: () => Promise<boolean>;
}

export interface Loaded {
  content: Content;
  game: Game | null;
  seats: Seat[];
}

export interface HostTransport {
  load: () => Promise<Loaded>;
  saveGame: (game: Game) => Promise<Saved>;
  saveSecret: (secret: Secret) => Promise<unknown>;
  saveSettings: (settings: Settings) => Promise<unknown>;
  answersTo: (qid: string) => Promise<Answer[]>;
  ratingsFor: (tid: string) => Promise<Rating[]>;
  outcomeOf: (rid: string) => Promise<Outcome>;
  addGuest: (name: string) => Promise<unknown>;
  removeSeat: (pid: string) => Promise<unknown>;
  clearSeats: () => Promise<unknown>;
}

export interface Host {
  state$: Observable<HostState>;
  actions: HostActions;
}

export interface Room {
  code: string;
  isSolo: boolean;
  state$: Observable<RoomState>;
  actions: PlayerActions;
  host: Host | null;
  start: () => () => void;
}
