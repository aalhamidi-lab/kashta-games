import type { Game } from "@/modules/game/game.types";

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

export const average = (values: number[]) =>
  oneDecimal(values.reduce((total, value) => total + value, 0) / values.length);

export const addPoints = (game: Game, name: string, points: number): Game => ({
  ...game,
  scores: { ...game.scores, [name]: oneDecimal((game.scores[name] ?? 0) + points) },
  hist: [...game.hist, [name, points]],
});

export const undoPoints = (game: Game): Game => {
  const last = game.hist.at(-1);
  if (last === undefined) return game;

  const [name, points] = last;
  return {
    ...game,
    scores: { ...game.scores, [name]: oneDecimal((game.scores[name] ?? 0) - points) },
    hist: game.hist.slice(0, -1),
  };
};

export const clearPoints = (game: Game): Game => ({ ...game, scores: {}, hist: [] });

export interface ScoreRow {
  name: string;
  points: number;
}

const byPoints = (a: ScoreRow, b: ScoreRow) => b.points - a.points;

export const scoreRows = ({ roster, scores }: Pick<Game, "roster" | "scores">): ScoreRow[] => {
  const gone = Object.keys(scores).filter(name => !roster.includes(name));
  return [...roster, ...gone].map(name => ({ name, points: scores[name] ?? 0 })).sort(byPoints);
};

export const leaderOf = ({ scores }: Game): ScoreRow | null =>
  Object.entries(scores)
    .map(([name, points]) => ({ name, points }))
    .sort(byPoints)[0] ?? null;
