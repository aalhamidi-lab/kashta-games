import { quizCategories } from "#content/categories.ts";
import { isDone } from "#game/answers.ts";
import { cellsOf, lettersDue, wordWorth } from "#game/asks/word.ts";
import { personOn, phonesHere } from "#game/people.ts";
import { MAX_NAME, WORD_TRIES } from "#game/rules.ts";
import type { Settings } from "#game/settings.ts";
import { ratersOf } from "#game/talk.ts";
import type {
  Actor,
  Ask,
  Award,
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

export type AskView = ChoiceView | WordView | LineView;

export interface RoundView {
  kind: "round";
  id: string;
  segment: RoundKind;
  no: number;
  total: number;
  isOver: boolean;
  gains: Record<string, number>;
  ask: AskView;
}

export type StageView = TurnView | RoundView;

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
  awards: ask.awards,
  done: game.people.filter(({ id }) => isDone(ask, id)).map(({ id }) => id),
  waiting: phonesHere(game, context)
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

const askView = (game: Game, { ask, segment }: Round, me: string | null, context: Context): AskView => {
  const base = askBase(game, ask, context);
  if (ask.kind === "word") return wordView(ask, me, base, context);
  return ask.kind === "line" ? lineView(ask, me, base) : choiceView(ask, segment, me, base);
};

const stageView = (game: Game, me: string | null, context: Context): StageView | null => {
  const { stage } = game;
  if (stage === null) return null;
  return stage.kind === "turn"
    ? turnView(game, stage, me, context)
    : { ...stage, ask: askView(game, stage, me, context) };
};

// why: this is all a phone ever receives, so an answer that is not out yet must never be in it.
export const viewFor = (game: Game, actor: Actor, context: Context): GameView => {
  const me = personOn(game, actor.device)?.id ?? null;
  return {
    settings: game.settings,
    people: game.people.map(person => personView(game, person, context)),
    segment: game.segment,
    stage: stageView(game, me, context),
    me,
    isHost: actor.isHost,
    isHostAway: context.isHostAway,
    lastAward: actor.isHost ? (game.ledger.at(-1) ?? null) : null,
    categories: actor.isHost ? quizCategories(context.bank.questions) : [],
    removed: actor.isHost ? context.bank.removed : [],
  };
};
