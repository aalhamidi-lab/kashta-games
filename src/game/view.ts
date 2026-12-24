import { quizCategories } from "#content/categories.ts";
import { isDone, playersOf, popperOn } from "#game/answers.ts";
import { popPoints, popsOf, rightBalloons } from "#game/asks/balloons.ts";
import { cellsOf, lettersDue, wordWorth } from "#game/asks/word.ts";
import { closingView, type ClosingView } from "#game/closing.ts";
import { personOn } from "#game/people.ts";
import { MAX_NAME, WORD_TRIES } from "#game/rules.ts";
import type { Settings } from "#game/settings.ts";
import { ratersOf } from "#game/talk.ts";
import type {
  Actor,
  Ask,
  Award,
  Balloon,
  BalloonsAsk,
  ChoiceAsk,
  Context,
  Game,
  LineAsk,
  Person,
  Round,
  RoundKind,
  Segment,
  Turn,
  WordAsk,
} from "#game/types.ts";
import { leftInLap } from "#game/whose-turn.ts";

export interface PersonView {
  id: string;
  name: string;
  face: number;
  points: number;
  hasPhone: boolean;
  isHere: boolean;
  isHost: boolean;
  isGone: boolean;
}

export interface TurnView extends Omit<Turn, "ratings"> {
  raters: string[];
  rated: string[];
  myRating: number | null;
  // what: how many have not had their turn in this lap.
  left: number;
}

interface AskViewBase {
  id: string;
  opensAt: number;
  endsAt: number;
  isClosing: boolean;
  isRevealed: boolean;
  nextAt: number | null;
  awards: Award[];
  done: string[];
  waiting: string[];
}

export interface ChoiceView extends AskViewBase {
  kind: "choice";
  category: string;
  text: string;
  options: string[];
  mine: number | null;
  isMineRight: boolean | null;
  right: number | null;
  reference: string;
  counts: number[] | null;
}

export interface WordView extends AskViewBase {
  kind: "word";
  hint: string;
  cells: (string | null)[];
  worth: number;
  triesLeft: number;
  isMineRight: boolean;
}

export interface LineView extends AskViewBase {
  kind: "line";
  tiles: string[];
  poet: string;
  halves: [string, string] | null;
  isMineRight: boolean | null;
}

export interface BalloonsView extends AskViewBase {
  kind: "balloons";
  topic: string;
  player: string | null;
  flight: number;
  balloons: Omit<Balloon, "isRight">[];
  canPop: boolean;
  mine: { balloon: number; isRight: boolean; points: number }[];
  points: number;
  rightCount: number;
  // why: only a screen that watches gets these, or thirty phones would hear of each other's every pop.
  scores: Record<string, number> | null;
  right: number[] | null;
}

export type AskView = ChoiceView | WordView | LineView | BalloonsView;

export interface RoundView {
  kind: "round";
  id: string;
  segment: RoundKind;
  no: number;
  total: number;
  isOver: boolean;
  gains: Record<string, number>;
  queue: string[];
  ask: AskView;
}

export type StageView = TurnView | RoundView | ClosingView;

export interface GameView {
  settings: Settings;
  people: PersonView[];
  segment: Segment;
  stage: StageView | null;
  me: string | null;
  isHost: boolean;
  isHostAway: boolean;
  lastAward: Award | null;
  // what: what only a host needs, to choose from.
  categories: string[];
  removed: Segment[];
}

const personView = (game: Game, person: Person, { present }: Context): PersonView => {
  const { id, name, face, points, device, isGone } = person;
  return {
    id,
    name: name.slice(0, MAX_NAME),
    face,
    points,
    hasPhone: device !== null,
    isHere: device !== null && present.has(device),
    isHost: device !== null && game.hosts.includes(device),
    isGone,
  };
};

const turnView = (game: Game, turn: Turn, me: string | null, context: Context): TurnView => {
  const { ratings, ...shown } = turn;
  return {
    ...shown,
    raters: ratersOf(game, turn, context).map(({ id }) => id),
    rated: Object.keys(ratings),
    myRating: me === null ? null : (ratings[me] ?? null),
    left: leftInLap(game, turn.deck),
  };
};

const askBase = (game: Game, ask: Ask, context: Context): AskViewBase => ({
  id: ask.id,
  opensAt: ask.opensAt,
  endsAt: ask.endsAt,
  isClosing: ask.closedAt !== null && !ask.isRevealed,
  isRevealed: ask.isRevealed,
  nextAt: ask.nextAt,
  awards: [...ask.awards, ...game.ledger.filter(byHand => byHand.ask === ask.id)],
  done: game.people.filter(({ id }) => isDone(ask, id)).map(({ id }) => id),
  waiting: playersOf(game, ask, context)
    .filter(({ id }) => !isDone(ask, id))
    .map(({ id }) => id),
});

const countsOf = ({ options, picks }: ChoiceAsk) =>
  options.map((_, option) => Object.values(picks).filter(pick => pick.option === option).length);

// why: only the race tells a phone at once whether it was right. The quiz keeps it for the reveal, or it would spread.
const choiceView = (ask: ChoiceAsk, segment: RoundKind, me: string | null, base: AskViewBase): ChoiceView => {
  const mine = me === null ? null : (ask.picks[me]?.option ?? null);
  const isJudged = ask.isRevealed || segment === "fast";
  const isOpenBook = ask.isRevealed && ask.right !== null;
  return {
    ...base,
    kind: "choice",
    category: ask.category,
    text: ask.text,
    options: ask.options,
    mine,
    isMineRight: isJudged && mine !== null && ask.right !== null ? mine === ask.right : null,
    right: isOpenBook ? ask.right : null,
    reference: ask.isRevealed ? ask.reference : "",
    counts: ask.isRevealed && ask.right === null ? countsOf(ask) : null,
  };
};

const wordView = (ask: WordAsk, me: string | null, base: AskViewBase, { now }: Context): WordView => ({
  ...base,
  kind: "word",
  hint: ask.hint,
  cells: cellsOf(ask),
  worth: wordWorth(lettersDue(ask, now)),
  triesLeft: WORD_TRIES - (me === null ? 0 : (ask.tries[me] ?? 0)),
  isMineRight: me !== null && me in ask.solved,
});

const lineView = (ask: LineAsk, me: string | null, base: AskViewBase): LineView => ({
  ...base,
  kind: "line",
  tiles: ask.tiles,
  poet: ask.poet,
  halves: ask.isRevealed ? ask.halves : null,
  isMineRight: me === null ? null : (ask.tried[me]?.isRight ?? null),
});

const scoresOf = (ask: BalloonsAsk) =>
  Object.fromEntries(Object.keys(ask.pops).map(person => [person, popPoints(ask, person)]));

const balloonsView = (ask: BalloonsAsk, popper: string | null, base: AskViewBase): BalloonsView => ({
  ...base,
  kind: "balloons",
  topic: ask.topic,
  player: ask.player,
  flight: ask.flight,
  balloons: ask.balloons.map(({ word, lane, after }) => ({ word, lane, after })),
  canPop: popper !== null,
  // why: when one phone goes around, everyone reads how that one player did as soon as the sky is empty.
  mine: popsOf(ask, popper ?? (ask.isRevealed ? ask.player : null)),
  points: popper === null ? 0 : popPoints(ask, popper),
  rightCount: rightBalloons(ask).length,
  scores: popper === null ? scoresOf(ask) : null,
  right: ask.isRevealed ? rightBalloons(ask) : null,
});

const askView = (game: Game, { ask, segment }: Round, actor: Actor, context: Context): AskView => {
  const me = personOn(game, actor.device)?.id ?? null;
  const base = askBase(game, ask, context);
  switch (ask.kind) {
    case "word":
      return wordView(ask, me, base, context);
    case "line":
      return lineView(ask, me, base);
    case "choice":
      return choiceView(ask, segment, me, base);
    case "balloons":
      return balloonsView(ask, popperOn(game, ask, actor, context)?.id ?? null, base);
  }
};

const stageView = (game: Game, actor: Actor, context: Context): StageView | null => {
  const { stage } = game;
  if (stage === null) return null;
  if (stage.kind === "round") return { ...stage, ask: askView(game, stage, actor, context) };
  if (stage.kind === "closing") return closingView(game, stage, actor, context);
  return turnView(game, stage, personOn(game, actor.device)?.id ?? null, context);
};

// why: this is all a phone ever receives, so an answer that is not out yet must never be in it.
export const viewFor = (game: Game, actor: Actor, context: Context): GameView => {
  const me = personOn(game, actor.device)?.id ?? null;
  return {
    settings: game.settings,
    people: game.people.map(person => personView(game, person, context)),
    segment: game.segment,
    stage: stageView(game, actor, context),
    me,
    isHost: actor.isHost,
    isHostAway: context.isHostAway,
    lastAward: actor.isHost ? (game.ledger.at(-1) ?? null) : null,
    categories: actor.isHost ? quizCategories(context.bank.questions) : [],
    removed: actor.isHost ? context.bank.removed : [],
  };
};
