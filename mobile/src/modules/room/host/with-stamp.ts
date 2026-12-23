import type { Stamp } from "@/api/host";
import type { Game } from "@/modules/game";

const stampedTalk = ({ talk }: Game, stamp: Stamp["t"]): Game["talk"] => {
  if (talk === null || talk.phase === "none" || talk.tid !== stamp?.tid) return talk;
  return { ...talk, end: stamp.end ?? talk.end, rateEnd: stamp.rateEnd ?? talk.rateEnd };
};

const stampedQuiz = ({ quiz }: Game, stamp: Stamp["q"]): Game["quiz"] => {
  if (!quiz?.q || quiz.q.qid !== stamp?.qid) return quiz;
  return { ...quiz, q: { ...quiz.q, end: stamp.end ?? quiz.q.end } };
};

const stampedFast = ({ fast }: Game, stamp: Stamp["f"]): Game["fast"] => {
  if (!fast?.q || fast.q.rid !== stamp?.rid) return fast;
  return { ...fast, q: { ...fast.q, go: stamp.go ?? fast.q.go, end: stamp.end ?? fast.q.end } };
};

const stampedPuzzle = ({ puz }: Game, stamp: Stamp["z"]): Game["puz"] => {
  if (!puz?.q || puz.q.rid !== stamp?.rid) return puz;
  return { ...puz, q: { ...puz.q, go: stamp.go ?? puz.q.go, end: stamp.end ?? puz.q.end } };
};

// why: the server closes each question by its own clock, so the host counts down to that same moment.
export const withStamp = (game: Game, { t, q, f, z }: Stamp): Game => ({
  ...game,
  talk: stampedTalk(game, t),
  quiz: stampedQuiz(game, q),
  fast: stampedFast(game, f),
  puz: stampedPuzzle(game, z),
});
