import { activeCategories, VERSE_CATEGORY, type Bank, type Content, type Question } from "@/modules/content";
import { pickFresh, shuffle, type Random } from "@/modules/game/chance";
import type { Answer, Blocked, Game, Inputs, PollQuestion, QuizQuestion, QuizRound } from "@/modules/game/game.types";
import { addPoints } from "@/modules/game/scores";
import { isQuizKind } from "@/modules/game/segments";

export const REVEAL_PAUSE_MS = 6000;
const QUIZ_POINTS = 10;
const QUIZ_WRONG_OPTIONS = 3;
const MAX_POLL_OPTIONS = 6;
const UNGRADED_LEVEL = 2;

interface DrawnQuestion {
  game: Game;
  k: number;
  question: Question;
}

export const drawQuestion = (
  game: Game,
  { bank, settings }: Content,
  categories: string[],
  random: Random
): DrawnQuestion | null => {
  const items = bank.questions.map((question, k) => ({ question, k }));
  const level = categories.includes(VERSE_CATEGORY) || settings.lvl === "all" ? null : Number(settings.lvl);
  const drawn = pickFresh({
    items: items.filter(({ question }) => categories.includes(question.category)),
    keyOf: ({ question }) => question.text,
    used: game.usedQ,
    prefer: ({ question }) => level === null || (question.level ?? UNGRADED_LEVEL) === level,
    random,
  });
  return drawn && { game: { ...game, usedQ: drawn.used }, ...drawn.item };
};

export const optionsOf = (question: Question, wrongCount: number, random: Random) =>
  shuffle([question.answer, ...shuffle(question.wrong, random).slice(0, wrongCount)], random);

export const answersToClose = ({ devs }: Game, isPoll: boolean) => (isPoll || devs < 2 ? devs : devs - 1);

const endRound = (game: Game, round: QuizRound): Game => ({ ...game, quiz: { ...round, active: false, q: null } });

const ask = (game: Game, round: QuizRound, q: QuizQuestion | PollQuestion): Game => ({
  ...game,
  quiz: { ...round, n: round.n + 1, q },
});

const askPoll = (game: Game, round: QuizRound, { bank, settings }: Content, inputs: Inputs): Game => {
  const drawn = pickFresh({
    items: bank.polls.map((poll, k) => ({ ...poll, k })),
    keyOf: poll => poll.text,
    used: game.usedP,
    random: inputs.random,
  });
  if (drawn === null) return endRound(game, round);

  const { text, options, k } = drawn.item;
  return ask({ ...game, usedP: drawn.used }, round, {
    qid: inputs.newId(),
    poll: true,
    k,
    c: "وش تسوي لو؟",
    q: text,
    opts: options.slice(0, MAX_POLL_OPTIONS),
    secs: settings.qtime,
    end: inputs.now + settings.qtime * 1000,
    rev: false,
    counts: null,
  });
};

export const nextQuizQuestion = (game: Game, content: Content, inputs: Inputs): Game => {
  const round = game.quiz;
  if (round === null) return game;
  if (round.kind === "poll") return askPoll(game, round, content, inputs);

  const { bank, settings } = content;
  const categories = round.kind === "verse" ? [VERSE_CATEGORY] : activeCategories(bank.questions, settings.cats);
  const drawn = drawQuestion(game, content, categories, inputs.random);
  if (drawn === null) return endRound(game, round);

  return ask(drawn.game, round, {
    qid: inputs.newId(),
    k: drawn.k,
    c: drawn.question.category,
    q: drawn.question.text,
    opts: optionsOf(drawn.question, QUIZ_WRONG_OPTIONS, inputs.random),
    secs: settings.qtime,
    end: inputs.now + settings.qtime * 1000,
    rev: false,
    a: null,
    win: [],
  });
};

export const startQuiz = (game: Game, content: Content, inputs: Inputs): Game | Blocked => {
  const kind = isQuizKind(game.mode) ? game.mode : "quiz";
  const round: QuizRound = { kind, active: true, total: content.settings.qcount, n: 0, q: null };
  const started = nextQuizQuestion({ ...game, mode: kind, quiz: round }, content, inputs);
  return started.quiz?.q ? started : "noContent";
};

const correctNames = (answers: Answer[], { opts }: QuizQuestion, answer: string | null) => {
  const correct = answers.filter(({ i }) => opts[i] === answer).sort((a, b) => a.at - b.at);
  return [...new Set(correct.map(({ name }) => name))];
};

export const revealQuiz = (game: Game, answers: Answer[], bank: Bank, now: number): Game => {
  const round = game.quiz;
  if (!round?.q || round.q.rev) return game;

  const { q } = round;
  const active = round.active && round.n < round.total;
  if (q.poll) {
    const counts = q.opts.map((_, i) => answers.filter(answer => answer.i === i).length);
    return { ...game, quiz: { ...round, active, next: 0, q: { ...q, rev: true, counts } } };
  }

  const source = bank.questions[q.k];
  const answer = source?.answer ?? null;
  const win = correctNames(answers, q, answer);
  return {
    ...win.reduce((scored, name) => addPoints(scored, name, QUIZ_POINTS), game),
    quiz: {
      ...round,
      active,
      next: now + REVEAL_PAUSE_MS,
      q: { ...q, rev: true, a: answer, win, ref: source?.reference ?? "" },
    },
  };
};

export const stopQuiz = (game: Game): Game => {
  const round = game.quiz;
  if (round === null) return game;
  return { ...game, quiz: { ...round, active: false, q: round.q?.rev === true ? round.q : null } };
};
