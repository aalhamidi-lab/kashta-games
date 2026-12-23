export type { Random } from "@/modules/game/chance";
export { nextStep, NO_SIGNALS, type Step } from "@/modules/game/director";
export { nextFastQuestion, revealFast, startFast, stopFast, type Prepared } from "@/modules/game/fast";
export type * from "@/modules/game/game.types";
export { newGame, reseated, restartGame } from "@/modules/game/new-game";
export {
  lettersDue,
  nextPuzzle,
  PUZZLES_PER_ROUND,
  revealPuzzle,
  showLetters,
  startPuzzles,
  stopPuzzles,
  wordPoints,
  type Outcome,
} from "@/modules/game/puzzle";
export { answersToClose, nextQuizQuestion, revealQuiz, startQuiz, stopQuiz } from "@/modules/game/quiz";
export { addPoints, clearPoints, leaderOf, scoreRows, undoPoints, type ScoreRow } from "@/modules/game/scores";
export {
  fastOnStage,
  isInPlay,
  isPuzzleKind,
  isQuestionOpen,
  isQuizKind,
  isTalkDeck,
  isTurnOpen,
  puzzleOnStage,
  quizOnStage,
  roundOnStage,
  selectSegment,
  settledSubjectOf,
  subjectOf,
  turnOnStage,
} from "@/modules/game/segments";
export { changeTopic, closeRating, closeTalk, drawTurn, startTalk } from "@/modules/game/talk";
