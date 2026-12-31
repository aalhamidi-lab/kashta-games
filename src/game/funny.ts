import { drawFresh, shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { leanOn, withLeans } from "#game/leans.ts";
import type { Funny, FunnyAnswer } from "#game/party-types.ts";
import { atTable, award, withoutEmptySeats } from "#game/people.ts";
import { hasRudeWord } from "#game/rude-text.ts";
import {
  CHOOSE_SECONDS,
  FEWEST_AT_PARTY,
  FUNNIES_PER_ROUND,
  LAUGH_POINTS,
  SETTLE_MS,
  WRITE_SECONDS,
} from "#game/rules.ts";
import { isSameAnswer } from "#game/same-text.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";
import { endOf, hasReader, hereIn } from "#game/writers.ts";

const onStage = (game: Game, stage: Funny, change: Partial<Funny>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

// why: with one ending there is nothing to choose between.
const FEWEST_TO_CHOOSE = 2;

const withOpening = (game: Game, next: Pick<Funny, "id" | "no" | "gains" | "isSwapped">, context: Context) => {
  const drawn = drawFresh({
    items: context.bank.openings,
    used: game.used.openings,
    level: game.settings.level,
    random: context.random,
  });
  if (drawn === null) return null;
  const { id, no, gains, isSwapped } = next;
  const order = atTable(game).map(person => person.id);
  const stage: Funny = {
    ...{ kind: "funny", id, step: "writing", no, total: FUNNIES_PER_ROUND, order, gains, isSwapped },
    opening: drawn.item.text,
    endings: {},
    answers: [],
    dropped: [],
    votes: {},
    leans: {},
    endsAt: endOf(game, order, WRITE_SECONDS, context),
  };
  return { ...game, used: { ...game.used, openings: drawn.used }, stage };
};

export const startFunny = (game: Game, context: Context): Outcome => {
  const table = withoutEmptySeats(game);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  return withOpening(table, { id: context.newId(), no: 1, gains: {}, isSwapped: false }, context) ?? "nothingLeft";
};

export const writeEnding = (game: Game, stage: Funny, person: string, text: string): Outcome => {
  const { step, order, endings } = stage;
  if (step !== "writing") return "late";
  if (!order.includes(person)) return "movedOn";
  if (hasRudeWord(text)) return "notNice";
  return onStage(game, stage, { endings: { ...endings, [person]: text } });
};

// why: when two write the same thing it stands there once, and both are paid for whoever laughs at it.
const withEnding = (answers: FunnyAnswer[], [person, text]: [string, string], newId: () => string): FunnyAnswer[] =>
  answers.some(one => isSameAnswer(one.text, text))
    ? answers.map(one => (isSameAnswer(one.text, text) ? { ...one, authors: [...one.authors, person] } : one))
    : [...answers, { id: newId(), text, authors: [person] }];

const toChecking = (game: Game, stage: Funny, { newId, random }: Context): Game => {
  const written = Object.entries(stage.endings).reduce<FunnyAnswer[]>((all, one) => withEnding(all, one, newId), []);
  return onStage(game, stage, { step: "checking", answers: shuffle(written, random), endsAt: null });
};

const awardsOf = (game: Game, { answers, votes }: Funny): Award[] =>
  atTable(game)
    .map(({ id: person }) => {
      const own = new Set(answers.filter(({ authors }) => authors.includes(person)).map(({ id }) => id));
      const laughs = Object.values(votes).filter(vote => own.has(vote)).length;
      return { person, points: laughs * LAUGH_POINTS };
    })
    .filter(({ points }) => points > 0);

const show = (game: Game, stage: Funny): Game => {
  const shown: Funny = { ...stage, ...withLeans(stage), step: "shown", endsAt: null };
  return award({ ...game, stage: shown }, awardsOf(game, shown));
};

const toChoosing = (game: Game, stage: Funny, context: Context): Game => {
  const answers = stage.answers.filter(({ id }) => !stage.dropped.includes(id));
  const played = notePlayed(game, "funny", context);
  const left: Funny = { ...stage, answers, dropped: [] };
  if (answers.length < FEWEST_TO_CHOOSE) return show(played, left);
  return onStage(played, left, {
    step: "choosing",
    endsAt: endOf(game, hereIn(game, stage), CHOOSE_SECONDS, context),
  });
};

export const pickFunniest = (game: Game, stage: Funny, person: string, id: string): Outcome => {
  if (stage.step !== "choosing") return "late";
  if (person in stage.votes) return "alreadyAnswered";
  const answer = stage.answers.find(one => one.id === id);
  if (answer === undefined || !stage.order.includes(person)) return "movedOn";
  if (answer.authors.includes(person)) return "ownAnswer";
  return onStage(game, stage, { votes: { ...stage.votes, [person]: id } });
};

export const leanFunniest = (game: Game, stage: Funny, person: string, id: string): Outcome =>
  leanOn(stage, [person, id], pickFunniest(game, stage, person, id), change => onStage(game, stage, change));

// what: the host takes away what does not suit the people in the room, and a second press puts it back.
export const dropEnding = (game: Game, stage: Funny, id: string): Outcome => {
  const { step, answers, dropped } = stage;
  if (step !== "checking" || !answers.some(one => one.id === id)) return "movedOn";
  return onStage(game, stage, {
    dropped: dropped.includes(id) ? dropped.filter(one => one !== id) : [...dropped, id],
  });
};

const over = (game: Game, stage: Funny): Game => onStage(game, stage, { step: "over", endsAt: null });

const nextFunny = (game: Game, stage: Funny, context: Context): Game => {
  if (stage.no >= stage.total || atTable(game).length < FEWEST_AT_PARTY) return over(game, stage);
  return withOpening(game, { ...stage, no: stage.no + 1, isSwapped: false }, context) ?? over(game, stage);
};

// why: a host who plays could take away the ending of a rival, so whatever does not suit goes with its opening.
export const swapFunny = (game: Game, stage: Funny, no: number, context: Context): Outcome => {
  if (stage.step !== "choosing" || stage.no !== no) return "movedOn";
  return withOpening(game, { ...stage, isSwapped: true }, context) ?? over(game, stage);
};

const closeWriting = (game: Game, stage: Funny, context: Context): Game => {
  const checking = toChecking(game, stage, context);
  if (hasReader(game, stage, context) || checking.stage?.kind !== "funny") return checking;
  return toChoosing(checking, checking.stage, context);
};

// what: the host goes on without waiting for the rest.
export const pushFunny = (game: Game, stage: Funny, context: Context): Outcome => {
  switch (stage.step) {
    case "writing":
      return closeWriting(game, stage, context);
    case "checking":
      return toChoosing(game, stage, context);
    case "choosing":
      return show(game, stage);
    case "shown":
      return nextFunny(game, stage, context);
    case "over":
      return "movedOn";
  }
};

export const stopFunny = (game: Game, stage: Funny): Game => {
  const hasShown = stage.no > 1 || stage.step === "shown";
  return hasShown ? over(game, stage) : { ...game, stage: null };
};

const isDone = (game: Game, stage: Funny, context: Context) => {
  const { step, endings, votes, endsAt } = stage;
  // why: the host who was reading may be gone, and then nobody is.
  if (step === "checking") return !hasReader(game, stage, context);
  const given = step === "writing" ? endings : votes;
  const isLate = endsAt !== null && context.now >= endsAt + SETTLE_MS;
  return isLate || hereIn(game, stage).every(id => id in given);
};

export const stepFunny = (game: Game, stage: Funny, context: Context): Game => {
  if (stage.step === "shown" || stage.step === "over") return game;
  if (hereIn(game, stage).length === 0) return stopFunny(game, stage);
  const next = isDone(game, stage, context) ? pushFunny(game, stage, context) : game;
  return typeof next === "string" ? game : next;
};
