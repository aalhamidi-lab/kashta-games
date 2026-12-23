import type { Game, PuzzleKind, QuizKind, Segment, TalkDeck } from "@/modules/game/game.types";

const TALK_DECKS: readonly Segment[] = ["talk", "story", "wisdom", "kind"] satisfies TalkDeck[];
const QUIZ_KINDS: readonly Segment[] = ["quiz", "verse", "poll"] satisfies QuizKind[];
const PUZZLE_KINDS: readonly Segment[] = ["word", "line"] satisfies PuzzleKind[];

export const isTalkDeck = (segment: Segment): segment is TalkDeck => TALK_DECKS.includes(segment);
export const isQuizKind = (segment: Segment): segment is QuizKind => QUIZ_KINDS.includes(segment);
export const isPuzzleKind = (segment: Segment): segment is PuzzleKind => PUZZLE_KINDS.includes(segment);

export const turnOnStage = ({ mode, talk }: Game) =>
  talk !== null && talk.phase !== "none" && talk.deck === mode ? talk : null;

export const quizOnStage = ({ mode, quiz }: Game) => (quiz?.kind === mode ? quiz : null);

export const fastOnStage = ({ mode, fast }: Game) => (mode === "fast" ? fast : null);

export const puzzleOnStage = ({ mode, puz }: Game) => (puz?.kind === mode ? puz : null);

export const roundOnStage = (game: Game) => quizOnStage(game) ?? fastOnStage(game) ?? puzzleOnStage(game);

export const isQuestionOpen = (game: Game) => {
  const q = roundOnStage(game)?.q ?? null;
  if (q === null) return false;
  return "rev" in q ? !q.rev : !q.done;
};

export const subjectOf = (game: Game): string | null => {
  const { mode, talk, quiz, fast, puz } = game;
  if (isTalkDeck(mode)) return talk === null || talk.phase === "none" ? null : talk.tid;
  if (isQuizKind(mode)) return quiz?.q?.qid ?? null;
  if (isPuzzleKind(mode)) return puz?.q?.rid ?? null;
  return mode === "fast" ? (fast?.q?.rid ?? null) : null;
};

export const isTurnOpen = ({ talk }: Game) => talk?.phase === "talk" || talk?.phase === "rate";

export const isInPlay = (game: Game) => isTurnOpen(game) || roundOnStage(game)?.active === true;

// what: the turn or question on stage once its speaker finished or its answer is out, which is when phones ring.
export const settledSubjectOf = (game: Game) => {
  const phase = turnOnStage(game)?.phase;
  const isWaiting = isQuestionOpen(game) || phase === "ready" || phase === "talk";
  return isWaiting ? null : subjectOf(game);
};

const talkFor = (game: Game, deck: TalkDeck): Game["talk"] => {
  const { talk } = game;
  const isKept = talk === null || talk.deck === deck || isTurnOpen(game);
  return isKept ? talk : { phase: "none", no: talk.no, deck };
};

const isQuizRunning = ({ quiz }: Game) => quiz?.active === true && quiz.q?.rev === false;

const isPuzzleRunning = ({ puz }: Game) => puz?.active === true && puz.q?.done === false;

export const selectSegment = (game: Game, segment: Segment): Game => {
  const next = { ...game, mode: segment };
  if (isTalkDeck(segment)) return { ...next, talk: talkFor(game, segment) };
  if (isQuizKind(segment) && game.quiz?.kind !== segment && !isQuizRunning(game)) return { ...next, quiz: null };
  if (isPuzzleKind(segment) && game.puz?.kind !== segment && !isPuzzleRunning(game)) return { ...next, puz: null };
  return next;
};
