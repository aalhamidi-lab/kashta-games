import { dishCells, isCooked, pinchesIn, turnStart } from "#game/asks/dish.ts";
import { placeWorth } from "#game/asks/globe.ts";
import { hitPoints, hitsOf, rightTargets } from "#game/asks/hunt.ts";
import { alikeIn, twinsIn, type Twins } from "#game/asks/same.ts";
import { beatenIn } from "#game/asks/whack.ts";
import { cellsOf, lettersDue, wordWorth } from "#game/asks/word.ts";
import { canCook } from "#game/cooking.ts";
import {
  choiceView,
  clueView,
  matesView,
  sureView,
  type ChoiceView,
  type ClueView,
  type MatesView,
  type SureView,
} from "#game/option-view.ts";
import { personOn } from "#game/people.ts";
import { playerOn } from "#game/players.ts";
import {
  landView,
  lineView,
  recallView,
  searchView,
  type LandView,
  type LineView,
  type RecallView,
  type SearchView,
} from "#game/puzzle-view.ts";
import { WORD_TRIES } from "#game/rules.ts";
import type {
  Actor,
  Balloon,
  BalloonsAsk,
  Context,
  DishAsk,
  Game,
  GlobeAsk,
  Head,
  HuntAsk,
  LetterTry,
  Popup,
  Round,
  SameAsk,
  Sign,
  WhackAsk,
  WordAsk,
} from "#game/types.ts";
import { askBase, type AskViewBase } from "#game/view-base.ts";

export interface WordView extends AskViewBase {
  kind: "word";
  hint: string;
  cells: (string | null)[];
  worth: number;
  triesLeft: number;
  isMineRight: boolean;
}

export interface DishView extends AskViewBase {
  kind: "dish";
  hint: string;
  cells: (string | null)[];
  given: string[];
  tries: LetterTry[];
  pinches: number;
  isCooked: boolean;
  cook: string | null;
  next: string | null;
  turnAt: number;
  canCook: boolean;
}

interface HuntViewBase extends AskViewBase {
  player: string | null;
  lasts: number;
  canPlay: boolean;
  mine: { target: number; isRight: boolean; points: number }[];
  points: number;
  rightCount: number;
  // why: only a screen that watches gets these, or thirty phones would hear of each other's every hit.
  scores: Record<string, number> | null;
}

export interface BalloonsView extends HuntViewBase {
  kind: "balloons";
  topic: string;
  targets: Omit<Balloon, "isRight">[];
  right: number[] | null;
}

export interface WhackView extends HuntViewBase {
  kind: "whack";
  heads: Head[];
  signs: Sign[];
  targets: Omit<Popup, "isRight">[];
  // what: how often each of them was hit, by everyone together, once the board is over.
  beaten: number[] | null;
}

export type HuntView = BalloonsView | WhackView;

export interface GlobeView extends AskViewBase {
  kind: "globe";
  text: string;
  player: string | null;
  canPlay: boolean;
  mine: string | null;
  isMineRight: boolean | null;
  right: string | null;
  // what: where everyone pressed, once the answer is out.
  picks: { person: string; country: string; points: number }[];
}

export interface SameView extends AskViewBase {
  kind: "same";
  text: string;
  mine: boolean | null;
  // why: nothing here is right or wrong, so everyone sees each hand as it goes up.
  alike: string[];
  twins: Twins | null;
}

export type { ChoiceView, ClueView, LandView, LineView, MatesView, RecallView, SearchView, SureView };

export type AskView =
  | ChoiceView
  | SureView
  | WordView
  | DishView
  | LineView
  | LandView
  | ClueView
  | RecallView
  | SearchView
  | HuntView
  | GlobeView
  | SameView
  | MatesView;

const wordView = (ask: WordAsk, me: string | null, base: AskViewBase, { now }: Context): WordView => ({
  ...base,
  kind: "word",
  hint: ask.hint,
  cells: cellsOf(ask),
  worth: wordWorth(ask.isRevealed ? ask.shown : lettersDue(ask, now)),
  triesLeft: WORD_TRIES - (me === null ? 0 : (ask.tries[me] ?? 0)),
  isMineRight: me !== null && me in ask.solved,
});

const dishView = (ask: DishAsk, isCook: boolean, base: AskViewBase): DishView => ({
  ...base,
  kind: "dish",
  hint: ask.hint,
  cells: dishCells(ask),
  given: ask.given,
  tries: ask.tries,
  pinches: pinchesIn(ask),
  isCooked: isCooked(ask),
  cook: ask.cook,
  next: ask.next,
  turnAt: turnStart(ask),
  canCook: isCook,
});

const scoresOf = (ask: HuntAsk) =>
  Object.fromEntries(Object.keys(ask.hits).map(person => [person, hitPoints(ask, person)]));

const huntBase = (ask: HuntAsk, player: string | null, base: AskViewBase): HuntViewBase => ({
  ...base,
  player: ask.player,
  lasts: ask.lasts,
  canPlay: player !== null,
  // why: when one phone goes around, everyone reads how that one player did as soon as the last target is gone.
  mine: hitsOf(ask, player ?? (ask.isRevealed ? ask.player : null)),
  points: player === null ? 0 : hitPoints(ask, player),
  rightCount: rightTargets(ask).length,
  scores: player === null ? scoresOf(ask) : null,
});

const balloonsView = (ask: BalloonsAsk, player: string | null, base: AskViewBase): BalloonsView => ({
  ...huntBase(ask, player, base),
  kind: "balloons",
  topic: ask.topic,
  targets: ask.targets.map(({ word, lane, after }) => ({ word, lane, after })),
  right: ask.isRevealed ? rightTargets(ask) : null,
});

const whackView = (ask: WhackAsk, player: string | null, base: AskViewBase): WhackView => ({
  ...huntBase(ask, player, base),
  kind: "whack",
  heads: ask.heads,
  signs: ask.signs,
  targets: ask.targets.map(({ head, pot, after }) => ({ head, pot, after })),
  beaten: ask.isRevealed ? beatenIn(ask) : null,
});

const globeView = (ask: GlobeAsk, player: string | null, base: AskViewBase): GlobeView => {
  const { text, picks, country, isRevealed } = ask;
  const mine = player === null ? null : (picks[player]?.country ?? null);
  return {
    ...base,
    kind: "globe",
    text,
    player: ask.player,
    canPlay: player !== null,
    mine,
    isMineRight: isRevealed && mine !== null ? mine === country : null,
    right: isRevealed ? country : null,
    picks: isRevealed
      ? Object.entries(picks).map(([person, pick]) => ({
          person,
          country: pick.country,
          points: placeWorth(ask, pick.country),
        }))
      : [],
  };
};

const sameView = ({ isOver }: Round, ask: SameAsk, me: string | null, base: AskViewBase): SameView => ({
  ...base,
  kind: "same",
  text: ask.text,
  mine: me === null ? null : (ask.said[me]?.isMe ?? null),
  alike: alikeIn(ask),
  twins: isOver ? twinsIn(ask) : null,
});

export const askView = (game: Game, round: Round, actor: Actor, context: Context): AskView => {
  const { ask, segment } = round;
  const me = personOn(game, actor.device)?.id ?? null;
  const base = askBase(game, ask, context);
  switch (ask.kind) {
    case "word":
      return wordView(ask, me, base, context);
    case "dish":
      return dishView(ask, canCook(game, ask, actor, context), base);
    case "line":
      return lineView(ask, me, base);
    case "land":
      return landView(ask, me, base);
    case "clue":
      return clueView(ask, me, base);
    case "recall":
      return recallView(ask, me, base);
    case "search":
      return searchView(round, ask, playerOn(game, ask, actor, context)?.id ?? null, base);
    case "same":
      return sameView(round, ask, me, base);
    case "mates":
      return matesView(ask, { actor, me }, base);
    case "choice":
      return choiceView(ask, segment, me, base);
    case "balloons":
      return balloonsView(ask, playerOn(game, ask, actor, context)?.id ?? null, base);
    case "whack":
      return whackView(ask, playerOn(game, ask, actor, context)?.id ?? null, base);
    case "sure":
      return sureView(round, ask, playerOn(game, ask, actor, context)?.id ?? null, base);
    case "globe":
      return globeView(ask, playerOn(game, ask, actor, context)?.id ?? null, base);
  }
};
