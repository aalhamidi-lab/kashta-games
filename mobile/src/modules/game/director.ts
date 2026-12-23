import type { FastRound, Game, PuzzleRound, QuizRound, Signals, TalkTurn, WordPuzzle } from "@/modules/game/game.types";
import { lettersDue } from "@/modules/game/puzzle";
import { answersToClose } from "@/modules/game/quiz";
import { fastOnStage, isTalkDeck, puzzleOnStage, quizOnStage, subjectOf } from "@/modules/game/segments";

export type Step =
  | { type: "closeTalk" | "closeRating" }
  | { type: "revealQuiz" | "nextQuiz" }
  | { type: "revealFast" | "nextFast" }
  | { type: "revealPuzzle" | "nextPuzzle" }
  | { type: "showLetters"; count: number };

const reached = (count: number, needed: number) => needed > 0 && count >= needed;

const ratersOf = ({ devs, roster, manual }: Game, { name }: TalkTurn) => {
  const speakerHasPhone = roster.includes(name) && !manual.includes(name);
  return speakerHasPhone ? devs - 1 : devs;
};

const talkStep = (game: Game, turn: TalkTurn, signals: Signals, now: number): Step | null => {
  if (turn.phase === "talk") {
    return signals.finished || now >= (turn.end ?? 0) ? { type: "closeTalk" } : null;
  }
  if (turn.phase !== "rate") return null;

  const isOver = now >= (turn.rateEnd ?? 0) || reached(signals.rated, ratersOf(game, turn));
  return isOver ? { type: "closeRating" } : null;
};

const quizStep = (game: Game, { active, next, q }: QuizRound, signals: Signals, now: number): Step | null => {
  if (q === null) return null;
  if (!q.rev) {
    const isOver = now >= q.end || reached(signals.answered, answersToClose(game, q.poll === true));
    return isOver ? { type: "revealQuiz" } : null;
  }
  const movesOnAlone = active && q.poll !== true;
  return movesOnAlone && now >= (next ?? 0) ? { type: "nextQuiz" } : null;
};

const fastStep = (game: Game, { active, next, q }: FastRound, signals: Signals, now: number): Step | null => {
  if (q === null) return null;
  if (q.done) return active && now >= (next ?? 0) ? { type: "nextFast" } : null;

  const isOver = now >= q.end || signals.winner !== null || reached(signals.tried, game.devs);
  return isOver ? { type: "revealFast" } : null;
};

const lettersStep = (q: WordPuzzle, now: number): Step | null => {
  const count = lettersDue(q, now);
  return Object.keys(q.show).length < count ? { type: "showLetters", count } : null;
};

const puzzleStep = (game: Game, { active, next, q }: PuzzleRound, signals: Signals, now: number): Step | null => {
  if (q === null) return null;
  if (q.done) return active && now >= (next ?? 0) ? { type: "nextPuzzle" } : null;

  const isGuessed = q.kind === "word" && signals.winner !== null;
  const isOver = now >= q.end || isGuessed || reached(signals.tried, game.devs);
  if (isOver) return { type: "revealPuzzle" };
  return q.kind === "word" ? lettersStep(q, now) : null;
};

export const NO_SIGNALS: Signals = {
  subject: null,
  answered: 0,
  tried: 0,
  rated: 0,
  finished: false,
  winner: null,
  right: [],
};

export const nextStep = (game: Game, latest: Signals, now: number): Step | null => {
  const signals = latest.subject === subjectOf(game) ? latest : NO_SIGNALS;
  const { talk } = game;
  if (isTalkDeck(game.mode)) {
    return talk === null || talk.phase === "none" ? null : talkStep(game, talk, signals, now);
  }

  const quiz = quizOnStage(game);
  if (quiz !== null) return quizStep(game, quiz, signals, now);

  const fast = fastOnStage(game);
  if (fast !== null) return fastStep(game, fast, signals, now);

  const puzzle = puzzleOnStage(game);
  return puzzle === null ? null : puzzleStep(game, puzzle, signals, now);
};
