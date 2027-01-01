import { isAnotherThing, saysSame, sharesWord } from "#game/alike.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { leanOn, withLeans } from "#game/leans.ts";
import type { Bluff, BluffAnswer, BluffQuestion } from "#game/party-types.ts";
import { atTable, award, withoutEmptySeats } from "#game/people.ts";
import { hasRudeWord } from "#game/rude-text.ts";
import {
  BLUFF_ANSWERS,
  BLUFFS_PER_ROUND,
  CHOOSE_SECONDS,
  FEWEST_AT_PARTY,
  FOOLED_POINTS,
  SETTLE_MS,
  TRUTH_POINTS,
  WRITE_SECONDS,
} from "#game/rules.ts";
import { isSameAnswer, isWithin, wordsOf } from "#game/same-text.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";
import { endOf, hasReader, hereIn } from "#game/writers.ts";

const onStage = (game: Game, stage: Bluff, change: Partial<Bluff>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

const withQuestion = (game: Game, stage: Omit<Bluff, "question">, context: Context): Game | null => {
  const drawn = drawFresh({
    items: context.bank.bluffs,
    used: game.used.bluffs,
    level: game.settings.level,
    random: context.random,
  });
  if (drawn === null) return null;
  const order = atTable(game).map(({ id }) => id);
  const next: Bluff = {
    ...stage,
    step: "writing",
    order,
    question: drawn.item,
    lies: {},
    answers: [],
    dropped: [],
    votes: {},
    leans: {},
    endsAt: endOf(game, order, WRITE_SECONDS, context),
  };
  return { ...game, used: { ...game.used, bluffs: drawn.used }, stage: next };
};

export const startBluff = (game: Game, context: Context): Outcome => {
  const table = withoutEmptySeats(game);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  const stage: Omit<Bluff, "question"> = {
    kind: "bluff",
    id: context.newId(),
    step: "writing",
    no: 1,
    total: BLUFFS_PER_ROUND,
    order: [],
    isSwapped: false,
    lies: {},
    answers: [],
    dropped: [],
    votes: {},
    leans: {},
    endsAt: null,
    gains: {},
  };
  return withQuestion(table, stage, context) ?? "nothingLeft";
};

// why: «البرتقال الأحمر» still says the truth, but a lie may well hold a word that is only like it.
export const isNearTruth = (text: string, { answer, alike }: Pick<BluffQuestion, "answer" | "alike">) =>
  isWithin(answer, text) ||
  [answer, ...alike].some(truth => saysSame(text, truth) || (isWithin(text, truth) && !isAnotherThing(text, truth)));

export const writeLie = (game: Game, stage: Bluff, person: string, text: string): Outcome => {
  const { step, lies, order, question } = stage;
  if (step !== "writing") return "late";
  if (!order.includes(person)) return "movedOn";
  if (isSameAnswer(text, question.answer)) return "sameAsTruth";
  if (isNearTruth(text, question)) return "nearTruth";
  if (hasRudeWord(text)) return "notNice";
  return onStage(game, stage, { lies: { ...lies, [person]: text } });
};

type Lie = [person: string, text: string];

// why: «كلب» is alike with both «الكلاب» and «كلب كبير», which are then one answer with it.
const withLie = (groups: Lie[][], lie: Lie): Lie[][] => {
  const isSame = (group: Lie[]) => group.some(([, text]) => saysSame(text, lie[1]));
  return [...groups.filter(group => !isSame(group)), [...groups.filter(isSame).flat(), lie]];
};

const shortestOf = (group: Lie[]) =>
  group.map(([, text]) => text).reduce((one, other) => (wordsOf(other).length < wordsOf(one).length ? other : one));

// why: when several invent the same thing it stands there once, in the fewest words, and all of them are paid.
const asAnswer = (group: Lie[], newId: () => string): BluffAnswer => ({
  id: newId(),
  text: shortestOf(group),
  kind: "lie",
  authors: group.map(([person]) => person),
});

// why: with few people, or few who wrote, the truth would stand almost alone, so the game adds some of its own.
const filled = (answers: BluffAnswer[], { question }: Bluff, gone: string[], { newId, random }: Context) => {
  const written = [...answers.flatMap(({ kind, text }) => (kind === "lie" ? text : [])), ...gone];
  const told = [...answers.map(({ text }) => text), ...gone];
  const other = shuffle(question.decoys, random).filter(decoy => !told.some(text => saysSame(text, decoy)));
  const isFar = (decoy: string) => !written.some(text => sharesWord(text, decoy));
  // why: «٣٠ يوم» is still better than nothing when everyone wrote of days, for then only the truth would be left.
  const free = [...other.filter(isFar), ...other.filter(decoy => !isFar(decoy))];
  const missing = Math.max(0, BLUFF_ANSWERS - answers.length);
  return [
    ...answers,
    ...free.slice(0, missing).map((text): BluffAnswer => ({ id: newId(), text, kind: "ours", authors: [] })),
  ];
};

const toChecking = (game: Game, stage: Bluff, context: Context): Game => {
  const { question, lies } = stage;
  const truth: BluffAnswer = { id: context.newId(), text: question.answer, kind: "true", authors: [] };
  const groups = Object.entries(lies).reduce<Lie[][]>(withLie, []);
  const made = groups.map(group => asAnswer(group, context.newId));
  const answers = shuffle(filled([truth, ...made], stage, [], context), context.random);
  return onStage(game, stage, { step: "checking", answers, endsAt: null });
};

const over = (game: Game, stage: Bluff): Game => onStage(game, stage, { step: "over", endsAt: null });

const withAnother = (game: Game, stage: Bluff, context: Context): Game =>
  withQuestion(game, { ...stage, isSwapped: true }, context) ?? over(game, stage);

// why: a host who plays could take away the answer of a rival, so whatever does not suit goes with its question.
export const swapBluff = (game: Game, stage: Bluff, no: number, context: Context): Outcome =>
  stage.step === "choosing" && stage.no === no ? withAnother(game, stage, context) : "movedOn";

const toChoosing = (game: Game, stage: Bluff, context: Context): Game => {
  const { answers, dropped } = stage;
  const gone = answers.filter(({ id }) => dropped.includes(id));
  // why: without the truth there is nothing to look for, so another question comes for everyone.
  if (gone.some(({ kind }) => kind === "true")) {
    return withAnother(game, stage, context);
  }
  const left = answers.filter(({ id }) => !dropped.includes(id));
  const refilled = filled(
    left,
    stage,
    gone.map(({ text }) => text),
    context
  );
  return onStage(notePlayed(game, "bluff", context), stage, {
    step: "choosing",
    // why: whatever came in for what was taken away would otherwise stand at the end, where it shows.
    answers: gone.length === 0 ? answers : shuffle(refilled, context.random),
    dropped: [],
    endsAt: endOf(game, hereIn(game, stage), CHOOSE_SECONDS, context),
  });
};

export const pickAnswer = (game: Game, stage: Bluff, person: string, id: string): Outcome => {
  if (stage.step !== "choosing") return "late";
  if (person in stage.votes) return "alreadyAnswered";
  const answer = stage.answers.find(one => one.id === id);
  if (answer === undefined || !stage.order.includes(person)) return "movedOn";
  if (answer.authors.includes(person)) return "ownAnswer";
  return onStage(game, stage, { votes: { ...stage.votes, [person]: id } });
};

export const leanAnswer = (game: Game, stage: Bluff, person: string, id: string): Outcome =>
  leanOn(stage, [person, id], pickAnswer(game, stage, person, id), change => onStage(game, stage, change));

// what: the host takes away what does not suit the people in the room, and a second press puts it back.
export const dropAnswer = (game: Game, stage: Bluff, id: string): Outcome => {
  const { step, answers, dropped } = stage;
  if (step !== "checking" || !answers.some(one => one.id === id)) return "movedOn";
  return onStage(game, stage, {
    dropped: dropped.includes(id) ? dropped.filter(one => one !== id) : [...dropped, id],
  });
};

const awardsOf = (game: Game, { answers, votes }: Bluff): Award[] => {
  const chosen = Object.values(votes);
  const paid = answers.flatMap(({ id, kind, authors }): Award[] => {
    if (kind === "true") {
      const knew = Object.keys(votes).filter(person => votes[person] === id);
      return knew.map(person => ({ person, points: TRUTH_POINTS }));
    }
    const fooled = chosen.filter(vote => vote === id).length;
    return authors.map(person => ({ person, points: fooled * FOOLED_POINTS }));
  });
  return atTable(game)
    .map(({ id: person }) => ({
      person,
      points: paid.filter(one => one.person === person).reduce((total, { points }) => total + points, 0),
    }))
    .filter(({ points }) => points > 0);
};

const show = (game: Game, stage: Bluff): Game => {
  const shown: Bluff = { ...stage, ...withLeans(stage), step: "shown", endsAt: null };
  return award({ ...game, stage: shown }, awardsOf(game, shown));
};

const nextBluff = (game: Game, stage: Bluff, context: Context): Game => {
  if (stage.no >= stage.total || atTable(game).length < FEWEST_AT_PARTY) return over(game, stage);
  return withQuestion(game, { ...stage, no: stage.no + 1, isSwapped: false }, context) ?? over(game, stage);
};

const closeWriting = (game: Game, stage: Bluff, context: Context): Game => {
  const checking = toChecking(game, stage, context);
  if (hasReader(game, stage, context) || checking.stage?.kind !== "bluff") return checking;
  return toChoosing(checking, checking.stage, context);
};

// what: the host goes on without waiting for the rest.
export const pushBluff = (game: Game, stage: Bluff, context: Context): Outcome => {
  switch (stage.step) {
    case "writing":
      return closeWriting(game, stage, context);
    case "checking":
      return toChoosing(game, stage, context);
    case "choosing":
      return show(game, stage);
    case "shown":
      return nextBluff(game, stage, context);
    case "over":
      return "movedOn";
  }
};

export const stopBluff = (game: Game, stage: Bluff): Game => {
  const hasShown = stage.no > 1 || stage.step === "shown";
  return hasShown ? over(game, stage) : { ...game, stage: null };
};

const isDone = (game: Game, stage: Bluff, context: Context) => {
  const { step, lies, votes, endsAt } = stage;
  // why: the host who was reading may be gone, and then nobody is.
  if (step === "checking") return !hasReader(game, stage, context);
  const given = step === "writing" ? lies : votes;
  const isLate = endsAt !== null && context.now >= endsAt + SETTLE_MS;
  return isLate || hereIn(game, stage).every(id => id in given);
};

export const stepBluff = (game: Game, stage: Bluff, context: Context): Game => {
  if (stage.step === "shown" || stage.step === "over") return game;
  if (hereIn(game, stage).length === 0) return stopBluff(game, stage);
  const next = isDone(game, stage, context) ? pushBluff(game, stage, context) : game;
  return typeof next === "string" ? game : next;
};

export const bluffWake = ({ endsAt }: Bluff) => (endsAt === null ? null : endsAt + SETTLE_MS);
