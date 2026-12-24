import { isDone, playerOn, playersOf } from "#game/answers.ts";
import { popPoints, popsOf, rightBalloons } from "#game/asks/balloons.ts";
import { placeWorth } from "#game/asks/globe.ts";
import { cellsOf, lettersDue, wordWorth } from "#game/asks/word.ts";
import { personOn } from "#game/people.ts";
import { WORD_TRIES } from "#game/rules.ts";
import type {
  Actor,
  Ask,
  Award,
  Balloon,
  BalloonsAsk,
  ChoiceAsk,
  Context,
  Game,
  GlobeAsk,
  LineAsk,
  Round,
  RoundKind,
  WordAsk,
} from "#game/types.ts";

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
  canPlay: boolean;
  mine: { balloon: number; isRight: boolean; points: number }[];
  points: number;
  rightCount: number;
  // why: only a screen that watches gets these, or thirty phones would hear of each other's every pop.
  scores: Record<string, number> | null;
  right: number[] | null;
}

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

export type AskView = ChoiceView | WordView | LineView | BalloonsView | GlobeView;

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
  canPlay: popper !== null,
  // why: when one phone goes around, everyone reads how that one player did as soon as the sky is empty.
  mine: popsOf(ask, popper ?? (ask.isRevealed ? ask.player : null)),
  points: popper === null ? 0 : popPoints(ask, popper),
  rightCount: rightBalloons(ask).length,
  scores: popper === null ? scoresOf(ask) : null,
  right: ask.isRevealed ? rightBalloons(ask) : null,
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

export const askView = (game: Game, { ask, segment }: Round, actor: Actor, context: Context): AskView => {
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
      return balloonsView(ask, playerOn(game, ask, actor, context)?.id ?? null, base);
    case "globe":
      return globeView(ask, playerOn(game, ask, actor, context)?.id ?? null, base);
  }
};
