import { carveMaze, DATE, SCORPIONS, START, WORD_CELLS } from "#game/asks/maze-grid.ts";
import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { FULL_POINTS, LATER_LINE_POINTS } from "#game/rules.ts";
import type { Award, Context, Game, MazeAsk } from "#game/types.ts";

const MAZE_SECONDS = 45;
const OPTIONS = 4;

// why: who named the last saying right gets a date on the board, as the owner asked.
const fedBy = ({ stage }: Game) => {
  const before = stage?.kind === "round" ? stage.ask : null;
  return before?.kind === "maze" && before.isRevealed ? before.awards.map(({ person }) => person) : [];
};

export const newMaze = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.sayings, used: game.used.sayings, random });
  if (drawn === null) return null;

  const { start, end } = drawn.item;
  const others = shuffle([...new Set(bank.sayings.map(saying => saying.end).filter(other => other !== end))], random);
  const options = shuffle([end, ...others.slice(0, OPTIONS - 1)], random);
  return {
    used: { ...game.used, sayings: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "maze",
      id: newId(),
      category: "",
      text: start,
      options,
      right: options.indexOf(end),
      reference: `${start} ${end}`,
      picks: {},
      grid: carveMaze(random),
      start: START,
      words: shuffle(WORD_CELLS, random).slice(0, options.length),
      scorpions: SCORPIONS,
      date: DATE,
      fed: fedBy(game),
    },
    seconds: MAZE_SECONDS,
  };
};

export const mazeAwards = ({ picks, right }: MazeAsk): Award[] =>
  Object.entries(picks)
    .filter(([, { option }]) => option === right)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person], place) => ({ person, points: place === 0 ? FULL_POINTS : LATER_LINE_POINTS }));
