import type { Bank } from "#content/schema.ts";
import type { Closing, Evening, Mark } from "#game/closing-types.ts";
import type { Excused, HandPart, Lap, LapPart, Terms } from "#game/lap-types.ts";
import type { Pick, WithOptions } from "#game/option-types.ts";
import type { PartyKind, PartyStage } from "#game/party-types.ts";
import type { Plan } from "#game/plan.ts";
import type { Pool } from "#game/pool.ts";
import type { ClueAsk, LandAsk, RecallAsk, SearchAsk } from "#game/puzzle-types.ts";
import type { Refusal } from "#game/refusal.ts";
import type { Round } from "#game/round-types.ts";
import type { Settings } from "#game/settings.ts";
import type { Settled } from "#game/settled.ts";
import type { Diary, Titles } from "#game/titles-types.ts";

export type {
  Closing,
  ClueAsk,
  Evening,
  Excused,
  HandPart,
  LandAsk,
  Lap,
  LapPart,
  Mark,
  Pick,
  Pool,
  RecallAsk,
  Refusal,
  Round,
  SearchAsk,
  Terms,
  WithOptions,
};

export type TalkDeck = "hello" | "talk" | "story" | "wisdom" | "kind";
export type ChoiceKind = "quiz" | "verse" | "poll" | "fast";
export type HuntKind = "balloons" | "whack";
export type PuzzleKind =
  | HuntKind
  | "word"
  | "dish"
  | "line"
  | "globe"
  | "sure"
  | "land"
  | "prophet"
  | "recall"
  | "search";
export type RoundKind = ChoiceKind | PuzzleKind | "same" | "mates";
export type Segment = "idle" | "closing" | "titles" | TalkDeck | RoundKind | PartyKind;

// why: in a poll someone is called to say why they chose what they did, and that is a talk like any other.
export type CalledFor = TalkDeck | "poll";

// what: what falls to one person at a time: a talk, being the friend in the kind deck, picking a letter, and so on.
export type Part = CalledFor | "friend" | "letter" | "describe" | "judge" | "tale" | "sketch" | "dial" | "mates";

export interface Person {
  id: string;
  name: string;
  face: number;
  // why: whoever holds this phone plays this seat. Around one phone nobody has any.
  device: string | null;
  // why: the other way of playing finds the phone of this seat here, or null for somebody who was only a name.
  kept?: string | null | undefined;
  isGone: boolean;
  points: number;
  // why: everyone is to get the same number of each, so each is counted.
  parts: Record<Part, number>;
  isPassed: boolean;
}

export interface Award {
  person: string;
  points: number;
  // why: whoever has no phone answers out loud and is paid by the host, and they too got this question right.
  ask?: string | undefined;
  // why: these do not count yet, because the lap they were earned in is not over.
  lap?: LapPart | undefined;
}

export type Topic =
  | { kind: "text"; text: string }
  | { kind: "image"; image: string }
  | { kind: "why"; text: string; choice: string | null }
  | { kind: "friend"; person: string };

export interface Turn {
  kind: "turn";
  id: string;
  deck: CalledFor;
  speaker: string;
  topic: Topic;
  isChanged: boolean;
  phase: "ready" | "talking" | "rating" | "done";
  endsAt: number | null;
  ratings: Record<string, number>;
  // what: the rating in the middle of all that were given.
  score: number | null;
  // why: a turn about an answer comes in the middle of a round, which goes on after it.
  round: Round | null;
}

export interface Timed {
  id: string;
  opensAt: number;
  endsAt: number;
  // why: taps after this moment are late, and taps before it still count while they travel until `revealsAt`.
  closedAt: number | null;
  revealsAt: number | null;
  isRevealed: boolean;
  nextAt: number | null;
  awards: Award[];
}

export interface ChoiceAsk extends WithOptions {
  kind: "choice";
}

export interface SureAsk extends WithOptions {
  kind: "sure";
  // why: as with the balloons, this is for one person when one phone goes around.
  player: string | null;
  // why: everyone says how sure they are of the category, and sees how sure the others are, before the question is out.
  step: "choosing" | "chosen" | "out";
  sure: Record<string, number>;
}

export interface WordAsk extends Timed {
  kind: "word";
  hint: string;
  word: string;
  order: number[];
  shown: number;
  tries: Record<string, number>;
  solved: Record<string, number>;
}

export interface LetterTry {
  person: string | null;
  letter: string | null;
  isRight: boolean;
}

export interface DishAsk extends Timed {
  kind: "dish";
  hint: string;
  word: string;
  // why: a word starts with some letters open, and nobody has points for those.
  given: string[];
  tries: LetterTry[];
  cook: string | null;
  next: string | null;
  // why: a turn starts only after everyone has seen what the last letter did, and `endsAt` is the end of this turn.
  turnAt: number;
}

export interface LineAsk extends Timed {
  kind: "line";
  halves: [string, string];
  poet: string;
  tiles: string[];
  tried: Record<string, { at: number; isRight: boolean }>;
}

export interface Target {
  isRight: boolean;
  after: number;
}

interface Hunt extends Timed {
  // why: when one phone goes around this is for one person, and otherwise everyone plays on a phone of their own.
  player: string | null;
  lasts: number;
  hits: Record<string, number[]>;
}

export interface Balloon extends Target {
  word: string;
  lane: number;
}

export interface BalloonsAsk extends Hunt {
  kind: "balloons";
  topic: string;
  targets: Balloon[];
}

export interface Head {
  // why: with few people at the table some are only characters, who have no seat and no name of their own.
  person: string | null;
  name: string | null;
  face: number;
}

export interface Sign {
  head: number;
  from: number;
}

export interface Popup extends Target {
  head: number;
  pot: number;
}

export interface WhackAsk extends Hunt {
  kind: "whack";
  heads: Head[];
  signs: Sign[];
  targets: Popup[];
}

export type HuntAsk = BalloonsAsk | WhackAsk;

export interface GlobeAsk extends Timed {
  kind: "globe";
  text: string;
  country: string;
  level: number;
  // why: as with the balloons, this is for one person when one phone goes around.
  player: string | null;
  picks: Record<string, { country: string; at: number }>;
}

export interface SameAsk extends Timed {
  kind: "same";
  text: string;
  said: Record<string, { isMe: boolean; at: number }>;
  // why: the round ends with those most alike, so who said each sentence before this one is kept.
  before: { text: string; alike: string[] }[];
}

export interface MatesAsk extends WithOptions {
  kind: "mates";
  // why: this is whose taste the others guess, so what they pick is the right answer.
  about: string;
  // why: with one phone there is no way to answer in secret, so everyone speaks and the host presses what was said.
  isAloud: boolean;
}

export type Ask =
  | ChoiceAsk
  | SureAsk
  | WordAsk
  | DishAsk
  | LineAsk
  | LandAsk
  | ClueAsk
  | RecallAsk
  | SearchAsk
  | HuntAsk
  | GlobeAsk
  | SameAsk
  | MatesAsk;

// why: everyone is told that a lap has ended, but only for as long as what was on at that moment.
export interface FinishedLap {
  part: LapPart;
  hasPoints: boolean;
  here: string[];
  during: string;
}

export interface Game {
  settings: Settings;
  // why: either everyone plays on a phone or nobody does, so that a question is the same game for the whole table.
  isOnePhone: boolean;
  hosts: string[];
  // why: whoever a host sends out still has the link, so their phone stays out until a host lets it in.
  dismissed: { id: string; name: string; device: string }[];
  people: Person[];
  segment: Segment;
  stage: Turn | Round | Closing | Titles | PartyStage | null;
  used: Record<Pool, string[]>;
  lastSpeaker: string | null;
  laps: Partial<Record<LapPart, Lap | undefined>>;
  finishedLap: FinishedLap | null;
  // why: a host who says that someone is not here settles points that way, so everyone gets to see whom they said it of.
  excused: Excused[];
  ledger: Award[];
  // why: only what was played this evening can be the best of it, so each segment keeps the moment it was last on.
  played: Partial<Record<Segment, number>>;
  evening: Evening | null;
  diary: Diary;
  plan: Plan;
}

export interface Context {
  now: number;
  bank: Bank;
  random: () => number;
  newId: () => string;
  // why: questions wait only for phones that are really here, so a closed phone never holds the table.
  present: ReadonlySet<string>;
  // why: someone who opens the game again in another browser wants their seat now, not when the wait for the old one ends.
  connected: ReadonlySet<string>;
  isHostAway: boolean;
  settled: Settled;
  // why: our rules know only the words we taught them. Null means nobody cleverer has looked at this question yet.
  compared: readonly (readonly string[])[] | null;
}

export interface Actor {
  device: string;
  isHost: boolean;
}

export type Outcome = Game | Refusal;
