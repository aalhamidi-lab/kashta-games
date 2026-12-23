import { fastOnStage, puzzleOnStage, quizOnStage, turnOnStage, type Game } from "@/modules/game";

const ANSWERING_MS = 1200;

// why: a timed question opens three seconds after the host taps start, so a phone asking less often opens it late.
const WAITING_MS = 2500;

const isAnswering = (game: Game) => {
  const round = quizOnStage(game) ?? fastOnStage(game) ?? puzzleOnStage(game);
  return round?.active === true || turnOnStage(game)?.phase === "rate";
};

export const paceOf = (game: Game | null) => (game !== null && isAnswering(game) ? ANSWERING_MS : WAITING_MS);
