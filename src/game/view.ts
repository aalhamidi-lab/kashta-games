import { quizCategories } from "#content/categories.ts";
import { askView, type AskView } from "#game/ask-view.ts";
import { isHandedAround } from "#game/asks/in-turn.ts";
import { bluffView, type BluffView } from "#game/bluff-view.ts";
import { bombView, type BombView } from "#game/bomb-view.ts";
import { closingView, type ClosingView } from "#game/closing.ts";
import { dialView, sketchView, type DialView, type SketchView } from "#game/craft-view.ts";
import { excusedIn, mayMiss, type ExcusedIn } from "#game/excused.ts";
import { funnyView, type FunnyView } from "#game/funny-view.ts";
import { lapEnd, type LapEnd } from "#game/lap-end.ts";
import { heldBy, isLapPart, openLaps, type OpenLap } from "#game/lap.ts";
import type { PartyStage } from "#game/party-types.ts";
import { outsiderView, tabooView, type OutsiderView, type TabooView } from "#game/party-view.ts";
import { isDismissed, personOn } from "#game/people.ts";
import type { Plan } from "#game/plan.ts";
import { purseAhead } from "#game/purses.ts";
import type { Swing } from "#game/round-types.ts";
import { MAX_NAME } from "#game/rules.ts";
import type { Settings } from "#game/settings.ts";
import { taleView, type TaleView } from "#game/tale-view.ts";
import { mayCloseRating, ratersOf } from "#game/talk.ts";
import type { Titles } from "#game/titles-types.ts";
import type { Actor, Award, Context, Game, Person, Round, RoundKind, Segment, Turn } from "#game/types.ts";
import { isLastCalled, turnsLeft } from "#game/whose-turn.ts";

export interface PersonView {
  id: string;
  name: string;
  face: number;
  points: number;
  held: number;
  hasPhone: boolean;
  isHere: boolean;
  isHost: boolean;
  isGone: boolean;
}

export interface TurnView extends Omit<Turn, "ratings" | "round"> {
  // why: whoever goes on from here names the question that this turn is about.
  round: { id: string; ask: string } | null;
  raters: string[];
  rated: string[];
  myRating: number | null;
  // what: how many have not had their turn in this lap.
  left: number;
  isLast: boolean;
  mayMiss: boolean;
  mayClose: boolean;
}

export interface RoundView {
  kind: "round";
  id: string;
  segment: RoundKind;
  no: number;
  total: number;
  isOver: boolean;
  gains: Record<string, number>;
  swings?: Record<string, Swing> | undefined;
  queue: string[];
  boards: number;
  mayMiss: boolean;
  ask: AskView;
}

export type StageView =
  | TurnView
  | RoundView
  | ClosingView
  | Titles
  | OutsiderView
  | TabooView
  | BombView
  | BluffView
  | FunnyView
  | TaleView
  | SketchView
  | DialView;

export interface GameView {
  settings: Settings;
  isOnePhone: boolean;
  people: PersonView[];
  segment: Segment;
  stage: StageView | null;
  me: string | null;
  isHost: boolean;
  isHostAway: boolean;
  isDismissed: boolean;
  plan: Plan;
  laps: OpenLap[];
  lapEnd: LapEnd | null;
  excused: ExcusedIn[];
  lastAward: Award | null;
  // why: everyone who waits sees what there is to play, and nothing that the owner has taken out.
  removed: Segment[];
  // what: what only a host needs, to choose from.
  categories: string[];
  dismissed: { id: string; name: string }[];
}

const personView = (game: Game, person: Person, context: Context): PersonView => {
  const { present } = context;
  const { id, name, face, points, device, isGone } = person;
  return {
    id,
    name: name.slice(0, MAX_NAME),
    face,
    points: points + purseAhead(game, id, context),
    held: heldBy(game, id),
    hasPhone: device !== null,
    isHere: device !== null && present.has(device),
    isHost: device !== null && game.hosts.includes(device),
    isGone,
  };
};

const turnView = (game: Game, turn: Turn, me: string | null, context: Context): TurnView => {
  const { ratings, round, ...shown } = turn;
  return {
    ...shown,
    round: round && { id: round.id, ask: round.ask.id },
    raters: ratersOf(game, turn, context).map(({ id }) => id),
    rated: Object.keys(ratings),
    myRating: me === null ? null : (ratings[me] ?? null),
    left: turnsLeft(game, turn.deck),
    isLast: isLastCalled(game, turn),
    mayMiss: isLapPart(turn.deck) && mayMiss(game, turn.speaker, isLastCalled(game, turn), context),
    mayClose: mayCloseRating(game, turn, context),
  };
};

const roundView = (game: Game, round: Round, actor: Actor, context: Context): RoundView => {
  const { terms, board, ...shown } = round;
  const { ask, queue } = round;
  const mayMissTurn = isHandedAround(ask) && mayMiss(game, ask.player, queue.length === 0, context);
  return { ...shown, mayMiss: mayMissTurn, ask: askView(game, round, actor, context) };
};

const partyStageView = (game: Game, stage: PartyStage, actor: Actor, context: Context): StageView => {
  switch (stage.kind) {
    case "outsider":
      return outsiderView(game, stage, actor, context);
    case "taboo":
      return tabooView(game, stage, actor, context);
    case "bomb":
      return bombView(game, stage, actor, context);
    case "bluff":
      return bluffView(game, stage, actor, context);
    case "funny":
      return funnyView(game, stage, actor, context);
    case "tale":
      return taleView(game, stage, actor, context);
    case "sketch":
      return sketchView(game, stage, actor, context);
    case "dial":
      return dialView(game, stage, actor, context);
  }
};

const stageView = (game: Game, actor: Actor, context: Context): StageView | null => {
  const { stage } = game;
  if (stage === null) return null;
  if (stage.kind === "round") return roundView(game, stage, actor, context);
  if (stage.kind === "titles") return stage;
  if (stage.kind === "closing") return closingView(game, stage, actor, context);
  if (stage.kind === "turn") return turnView(game, stage, personOn(game, actor.device)?.id ?? null, context);
  return partyStageView(game, stage, actor, context);
};

// why: this is all a phone ever receives, so an answer that is not out yet must never be in it.
export const viewFor = (game: Game, actor: Actor, context: Context): GameView => {
  const me = personOn(game, actor.device)?.id ?? null;
  return {
    settings: game.settings,
    isOnePhone: game.isOnePhone,
    people: game.people.map(person => personView(game, person, context)),
    segment: game.segment,
    stage: stageView(game, actor, context),
    me,
    isHost: actor.isHost,
    isHostAway: context.isHostAway,
    isDismissed: isDismissed(game, actor.device),
    plan: game.plan,
    laps: openLaps(game),
    lapEnd: lapEnd(game),
    excused: excusedIn(game),
    lastAward: actor.isHost ? (game.ledger.at(-1) ?? null) : null,
    categories: actor.isHost ? quizCategories(context.bank.questions) : [],
    removed: context.bank.removed,
    dismissed: actor.isHost ? game.dismissed.map(({ id, name }) => ({ id, name })) : [],
  };
};
