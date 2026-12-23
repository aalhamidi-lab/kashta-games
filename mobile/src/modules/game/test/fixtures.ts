import { DEFAULT_SETTINGS, type Bank, type Content, type Question, type Settings } from "@/modules/content";
import type { Game, Inputs, Signals } from "@/modules/game/game.types";
import { newGame } from "@/modules/game/new-game";

export const NOW = 1_000_000;

const EMPTY_BANK: Bank = {
  version: 10,
  questions: [],
  topics: [],
  images: [],
  stories: [],
  wisdom: [],
  polls: [],
  words: [],
  lines: [],
};

export const contentOf = (bank: Partial<Bank>, settings: Partial<Settings> = {}): Content => ({
  bank: { ...EMPTY_BANK, ...bank },
  settings: { ...DEFAULT_SETTINGS, ...settings },
});

export const questionOf = (text: string, more: Partial<Question> = {}): Question => ({
  category: "تاريخ",
  text,
  answer: "الصح",
  wrong: ["غلط ١", "غلط ٢", "غلط ٣", "غلط ٤", "غلط ٥"],
  reference: "المرجع",
  level: 2,
  ...more,
});

export const gameOf = (names: string[], more: Partial<Game> = {}): Game => ({
  ...newGame(),
  roster: names,
  devs: names.length,
  ...more,
});

export const inputsAt = (now = NOW, random: Inputs["random"] = () => 0): Inputs => {
  let ids = 0;
  return {
    now,
    random,
    newId: () => {
      ids++;
      return `id${now}-${ids}`;
    },
  };
};

export const signalsFor = (subject: string, more: Partial<Signals> = {}): Signals => ({
  subject,
  answered: 0,
  tried: 0,
  rated: 0,
  finished: false,
  winner: null,
  right: [],
  ...more,
});
