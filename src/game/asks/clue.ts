import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh, shuffle } from "#game/chance.ts";
import { CLUE_MS, CLUE_POINTS, PROPHET_OPTIONS } from "#game/rules.ts";
import type { Award, ClueAsk, Context, Game } from "#game/types.ts";

const SECONDS_AFTER_LAST_CLUE = 12;

export const PROPHET_QUESTION = "من النبي؟";

export const newClue = (game: Game, { bank, random, newId }: Context): NewAsk | null => {
  const drawn = drawFresh({ items: bank.prophets, used: game.used.prophets, level: game.settings.level, random });
  if (drawn === null) return null;

  const { name, clues, reference } = drawn.item;
  const others = bank.prophets.map(prophet => prophet.name).filter(other => other !== name);
  const options = shuffle([name, ...shuffle([...new Set(others)], random).slice(0, PROPHET_OPTIONS - 1)], random);
  return {
    used: { ...game.used, prophets: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "clue",
      id: newId(),
      category: "",
      text: PROPHET_QUESTION,
      options,
      origins: [],
      right: options.indexOf(name),
      reference,
      picks: {},
      clues,
      shown: 1,
    },
    seconds: ((clues.length - 1) * CLUE_MS) / 1000 + SECONDS_AFTER_LAST_CLUE,
  };
};

// what: how many clues were out at a moment. The first is out as soon as the question opens.
export const cluesAt = ({ clues, opensAt }: Pick<ClueAsk, "clues" | "opensAt">, at: number) =>
  Math.min(clues.length, 1 + Math.max(0, Math.floor((at - opensAt) / CLUE_MS)));

export const nextClueAt = (ask: ClueAsk) => (ask.shown < ask.clues.length ? ask.opensAt + ask.shown * CLUE_MS : null);

export const clueWorth = (clues: number) => CLUE_POINTS[Math.min(clues, CLUE_POINTS.length) - 1] ?? 0;

export const clueAwards = (ask: ClueAsk): Award[] =>
  Object.entries(ask.picks)
    .filter(([, { option }]) => option === ask.right)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person, { at }]) => ({ person, points: clueWorth(cluesAt(ask, at)) }));
