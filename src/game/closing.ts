import { atTable, average, personOn, phonesHere } from "#game/people.ts";
import { boxesFor, canOpenBox } from "#game/prize.ts";
import { PLAYABLE } from "#game/rules.ts";
import type { Actor, Closing, Context, Evening, Game, Mark, Outcome, Segment } from "#game/types.ts";

// why: a room lives for weeks, and what was played or said last week belongs to another evening.
const EVENING_MS = 10 * 3_600_000;

const isTonight = (at: number | undefined, now: number) => at !== undefined && now < at + EVENING_MS;

const playedTonight = ({ played }: Game, now: number) => PLAYABLE.filter(segment => isTonight(played[segment], now));

export const notePlayed = (game: Game, segment: Segment, { now }: Context): Game => ({
  ...game,
  played: { ...game.played, [segment]: now },
});

// why: a table that plays on after the closing and closes again has already given its marks.
const eveningFor = ({ evening }: Game, { now, newId }: Context): Evening =>
  isTonight(evening?.closedAt, now) && evening !== null ? evening : { id: newId(), closedAt: now, marks: {} };

export const openClosing = (game: Game, context: Context): Outcome => {
  if (atTable(game).length === 0) return "noPlayers";
  const evening = eveningFor(game, context);
  // why: whoever chooses the closing again while it is on would shut a box that the table has seen open.
  if (game.stage?.kind === "closing" && game.stage.id === evening.id) return game;
  const stage = {
    kind: "closing",
    id: evening.id,
    calledAt: context.now,
    isRevealed: false,
    boxes: boxesFor(game, context),
    box: null,
    openedAt: null,
  } as const;
  return { ...game, segment: "closing", evening, stage };
};

const closingOn = ({ stage }: Game, evening: string) =>
  stage?.kind === "closing" && stage.id === evening ? stage : null;

const marksIn = ({ evening }: Game) => evening?.marks ?? {};

const canRate = (game: Game, { device, isHost }: Actor) => isHost || personOn(game, device) !== undefined;

interface Given extends Mark {
  evening: string;
}

export const giveMark = (game: Game, actor: Actor, given: Given, { now }: Context): Outcome => {
  const { evening } = game;
  if (evening === null || closingOn(game, given.evening) === null) return "movedOn";
  if (!canRate(game, actor)) return "notSeated";
  const best = playedTonight(game, now).find(segment => segment === given.best) ?? null;
  const marks = { ...evening.marks, [actor.device]: { score: given.score, best } };
  return { ...game, evening: { ...evening, marks } };
};

export const showMarks = (game: Game, evening: string): Outcome => {
  const closing = closingOn(game, evening);
  if (closing === null || Object.keys(marksIn(game)).length === 0) return "movedOn";
  return { ...game, stage: { ...closing, isRevealed: true } };
};

const isWaitedFor = (game: Game, device: string | null) => device !== null && !(device in marksIn(game));

// what: the average comes out by itself once every phone at the table has given its mark.
export const stepClosing = (game: Game, closing: Closing, context: Context): Game => {
  if (closing.isRevealed || Object.keys(marksIn(game)).length === 0) return game;
  const isWaiting = phonesHere(game, context).some(({ device }) => isWaitedFor(game, device));
  return isWaiting ? game : { ...game, stage: { ...closing, isRevealed: true } };
};

const favouritesOf = (marks: Mark[]) => {
  const votesFor = (segment: Segment) => marks.filter(({ best }) => best === segment).length;
  const most = Math.max(...PLAYABLE.map(votesFor));
  return most === 0 ? [] : PLAYABLE.filter(segment => votesFor(segment) === most);
};

export interface ClosingView extends Omit<Closing, "boxes"> {
  // why: what lies in the boxes stays hidden until whoever won has chosen one.
  boxes: (string | null)[];
  canOpen: boolean;
  played: Segment[];
  canRate: boolean;
  mine: Mark | null;
  // why: a host without a seat gives a mark as well but has no face to show, so the marks have a count of their own.
  count: number;
  rated: string[];
  waiting: string[];
  average: number | null;
  favourites: Segment[];
}

export const closingView = (game: Game, closing: Closing, actor: Actor, context: Context): ClosingView => {
  const marks = marksIn(game);
  const given = Object.values(marks);
  const isOut = closing.isRevealed && given.length > 0;
  return {
    ...closing,
    boxes: closing.boxes.map(prize => (closing.box === null ? null : prize)),
    canOpen: closing.box === null && canOpenBox(game, actor),
    played: playedTonight(game, context.now),
    canRate: canRate(game, actor),
    mine: marks[actor.device] ?? null,
    count: given.length,
    rated: atTable(game)
      .filter(({ device }) => device !== null && device in marks)
      .map(({ id }) => id),
    waiting: phonesHere(game, context)
      .filter(({ device }) => isWaitedFor(game, device))
      .map(({ id }) => id),
    // why: whoever sees the average first gives a mark like everyone else's.
    average: isOut ? average(given.map(({ score }) => score)) : null,
    favourites: isOut ? favouritesOf(given) : [],
  };
};
